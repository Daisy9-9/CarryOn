<?php

namespace App\Services;

use App\Models\Order;
use App\Models\User;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/**
 * Talks to the Telegram Bot API: sends receipts and handles messages users send to the bot.
 */
class TelegramService
{
    public function isConfigured(): bool
    {
        return filled(config('telegram.bot_token')) && filled(config('telegram.bot_username'));
    }

    public function botUsername(): string
    {
        return ltrim((string) config('telegram.bot_username'), '@');
    }

    // ------------------------------------------------------------------
    // Low-level API calls
    // ------------------------------------------------------------------

    private function http(int $timeout = 10): PendingRequest
    {
        return Http::baseUrl('https://api.telegram.org/bot' . config('telegram.bot_token'))
            ->timeout($timeout)
            ->withOptions(['verify' => config('telegram.verify_ssl', true)])
            ->acceptJson();
    }

    /** Call a Bot API method. Returns the "result" field, or null on any error. */
    public function call(string $method, array $params = [], int $timeout = 10): mixed
    {
        if (! $this->isConfigured()) {
            return null;
        }

        try {
            $response = $this->http($timeout)->post($method, $params);

            if ($response->successful() && $response->json('ok')) {
                return $response->json('result');
            }

            Log::warning('Telegram API error', [
                'method' => $method,
                'status' => $response->status(),
                'description' => $response->json('description'),
            ]);
        } catch (Throwable $e) {
            Log::warning('Telegram API unreachable', ['method' => $method, 'error' => $e->getMessage()]);
        }

        return null;
    }

    public function sendMessage(string|int $chatId, string $html, ?array $replyMarkup = null): bool
    {
        $params = [
            'chat_id' => $chatId,
            'text' => $html,
            'parse_mode' => 'HTML',
            'link_preview_options' => ['is_disabled' => true],
        ];
        if ($replyMarkup) {
            $params['reply_markup'] = $replyMarkup;
        }

        return $this->call('sendMessage', $params) !== null;
    }

    // ------------------------------------------------------------------
    // Account linking
    // ------------------------------------------------------------------

    /** Create a one-time link that opens the bot and connects it to this user. */
    public function createLink(User $user): array
    {
        $token = Str::random(40); // Telegram allows A-Z a-z 0-9 _ - up to 64 chars
        $expiresAt = now()->addMinutes(config('telegram.link_ttl_minutes', 10));

        $user->forceFill([
            'telegram_link_token' => $token,
            'telegram_link_expires_at' => $expiresAt,
        ])->save();

        return [
            'url' => 'https://t.me/' . $this->botUsername() . '?start=' . $token,
            'expires_at' => $expiresAt,
        ];
    }

    public function unlink(User $user): void
    {
        $user->forceFill([
            'telegram_chat_id' => null,
            'telegram_username' => null,
            'telegram_link_token' => null,
            'telegram_link_expires_at' => null,
        ])->save();
    }

    // ------------------------------------------------------------------
    // Incoming messages (from polling or webhook)
    // ------------------------------------------------------------------

    public function handleUpdate(array $update): void
    {
        $message = $update['message'] ?? null;
        $text = trim($message['text'] ?? '');
        $chat = $message['chat'] ?? null;

        // Only private chats with text
        if (! $message || $text === '' || ($chat['type'] ?? '') !== 'private') {
            return;
        }

        $chatId = (string) $chat['id'];
        [$command, $argument] = array_pad(preg_split('/\s+/', $text, 2), 2, '');
        $command = strtolower(explode('@', $command)[0]); // "/orders@CarryOnBot" -> "/orders"

        match ($command) {
            '/start' => $this->handleStart($chatId, $argument, $message['from'] ?? []),
            '/orders' => $this->handleOrders($chatId),
            '/receipt' => $this->handleReceipt($chatId, $argument),
            '/unlink' => $this->handleUnlink($chatId),
            default => $this->sendHelp($chatId),
        };
    }

    private function handleStart(string $chatId, string $token, array $from): void
    {
        if ($token === '') {
            $linked = User::where('telegram_chat_id', $chatId)->first();
            $linked
                ? $this->sendMessage($chatId, "👋 Welcome back, <b>{$this->e($linked->name)}</b>!\n\n" . $this->helpText())
                : $this->sendMessage($chatId, $this->notLinkedText());
            return;
        }

        $user = User::where('telegram_link_token', $token)
            ->where('telegram_link_expires_at', '>', now())
            ->first();

        if (! $user) {
            $this->sendMessage(
                $chatId,
                "⚠️ This link has expired or was already used.\n\nOpen the CarryOn website → <b>Account</b> → <b>Connect Telegram</b> to get a new one."
            );
            return;
        }

        DB::transaction(function () use ($user, $chatId, $from) {
            // One Telegram chat can belong to one account: disconnect any other account using it
            User::where('telegram_chat_id', $chatId)->where('id', '!=', $user->id)
                ->update(['telegram_chat_id' => null, 'telegram_username' => null]);

            $user->forceFill([
                'telegram_chat_id' => $chatId,
                'telegram_username' => $from['username'] ?? null,
                'telegram_link_token' => null,
                'telegram_link_expires_at' => null,
            ])->save();
        });

        $this->sendMessage(
            $chatId,
            "✅ <b>Telegram connected!</b>\n\n"
            . "Account: <b>{$this->e($user->name)}</b> ({$this->maskPhone($user->phone)})\n"
            . "From now on, every order receipt will be sent here so you always have a copy.\n\n"
            . $this->helpText()
        );
    }

    private function handleOrders(string $chatId): void
    {
        $user = User::where('telegram_chat_id', $chatId)->first();
        if (! $user) {
            $this->sendMessage($chatId, $this->notLinkedText());
            return;
        }

        $orders = $user->orders()->latest()->limit(10)->get();
        if ($orders->isEmpty()) {
            $this->sendMessage($chatId, '🛍 You have no orders yet.');
            return;
        }

        $lines = $orders->map(fn (Order $o) => sprintf(
            '• <code>%s</code> — %s — <b>$%s</b> — %s',
            $o->order_ref,
            $o->created_at->timezone('Asia/Phnom_Penh')->format('d M Y'),
            number_format((float) $o->total_usd, 2),
            ucfirst($o->status)
        ))->implode("\n");

        $this->sendMessage(
            $chatId,
            "🧾 <b>Your latest orders</b>\n\n{$lines}\n\nSend <code>/receipt CO-XXXXXX</code> to get a full receipt again."
        );
    }

    private function handleReceipt(string $chatId, string $orderRef): void
    {
        $user = User::where('telegram_chat_id', $chatId)->first();
        if (! $user) {
            $this->sendMessage($chatId, $this->notLinkedText());
            return;
        }

        $order = $orderRef !== ''
            ? $user->orders()->where('order_ref', strtoupper(trim($orderRef)))->first()
            : $user->orders()->latest()->first();

        if (! $order) {
            $this->sendMessage($chatId, '❓ Order not found. Send /orders to see your order numbers.');
            return;
        }

        $this->sendReceipt($order);
    }

    private function handleUnlink(string $chatId): void
    {
        $user = User::where('telegram_chat_id', $chatId)->first();
        if ($user) {
            $this->unlink($user);
        }
        $this->sendMessage($chatId, '👋 Telegram disconnected. You will no longer receive receipts here.');
    }

    private function sendHelp(string $chatId): void
    {
        $this->sendMessage($chatId, $this->helpText());
    }

    private function helpText(): string
    {
        return "<b>Commands</b>\n"
            . "/orders — your latest orders\n"
            . "/receipt CO-XXXXXX — get a receipt again\n"
            . "/unlink — stop receiving receipts here";
    }

    private function notLinkedText(): string
    {
        return "👋 Hi! This is the <b>" . $this->e(config('telegram.shop_name')) . "</b> receipt bot.\n\n"
            . "To receive your receipts here, open the CarryOn website, log in, then go to "
            . "<b>Account</b> → <b>Connect Telegram</b>.";
    }

    // ------------------------------------------------------------------
    // Receipts
    // ------------------------------------------------------------------

    /** Send the receipt of an order to its owner's Telegram. Returns true when delivered. */
    public function sendReceipt(Order $order): bool
    {
        $order->loadMissing('items', 'user');
        $chatId = $order->user?->telegram_chat_id;

        if (! $chatId) {
            return false;
        }

        $sent = $this->sendMessage($chatId, $this->formatReceipt($order));

        if ($sent) {
            $order->forceFill(['receipt_sent_at' => now()])->save();
        }

        return $sent;
    }

    public function formatReceipt(Order $order): string
    {
        $date = $order->created_at->timezone('Asia/Phnom_Penh')->format('d M Y, H:i');
        $money = fn ($v) => '$' . number_format((float) $v, 2);

        $items = $order->items->map(function ($item) use ($money) {
            $options = collect([$item->selected_size, $item->selected_color])->filter()->implode(' · ');

            return "• {$this->e($item->product_name)}"
                . ($options ? "\n   <i>{$this->e($options)}</i>" : '')
                . "\n   {$item->quantity} × {$money($item->unit_price_usd)} = <b>{$money($item->total_price_usd)}</b>";
        })->implode("\n");

        $shipping = (float) $order->shipping_fee_usd > 0 ? $money($order->shipping_fee_usd) : 'Free';
        $payment = match ($order->payment_method) {
            'card' => 'Card',
            'khqr' => 'KHQR (ABA / Bakong) — screenshot to verify',
            default => 'Cash on delivery',
        };

        return "🧾 <b>" . $this->e(config('telegram.shop_name')) . " — Receipt</b>\n"
            . "Order: <code>{$order->order_ref}</code>\n"
            . "Date: {$date}\n"
            . "Status: " . ucfirst($order->status) . "\n\n"
            . "<b>Items</b>\n{$items}\n\n"
            . "Subtotal: {$money($order->subtotal_usd)}\n"
            . "Delivery: {$shipping}\n"
            . "<b>Total: {$money($order->total_usd)}</b>\n"
            . "Payment: {$payment}\n\n"
            . "<b>Deliver to</b>\n"
            . "{$this->e($order->full_name)} · {$this->e($order->phone)}\n"
            . "{$this->e($order->address)}, {$this->e($order->city)}\n\n"
            . "Thank you for shopping with CarryOn! 💐";
    }

    // ------------------------------------------------------------------

    private function e(?string $text): string
    {
        return htmlspecialchars((string) $text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }

    private function maskPhone(?string $phone): string
    {
        $phone = (string) $phone;

        return strlen($phone) > 4 ? str_repeat('•', strlen($phone) - 3) . substr($phone, -3) : $phone;
    }
}
