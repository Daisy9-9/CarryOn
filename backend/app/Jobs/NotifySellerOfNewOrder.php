<?php

namespace App\Jobs;

use App\Models\Order;
use App\Models\User;
use App\Services\TelegramService;
use Illuminate\Foundation\Bus\Dispatchable;

/**
 * Sends "🛎 New order" to the seller's Telegram (if the seller connected Telegram
 * on their Account page). Dispatched after the response, so checkout never waits for it.
 */
class NotifySellerOfNewOrder
{
    use Dispatchable;

    public function __construct(public int $orderId)
    {
    }

    public function handle(TelegramService $telegram): bool
    {
        $order = Order::with('items')->find($this->orderId);
        $seller = User::where('role', User::ROLE_SELLER)
            ->whereNotNull('seller_approved_at')
            ->whereNotNull('telegram_chat_id')
            ->first();

        if (! $order || ! $seller) {
            return false;
        }

        $message = "🛎 <b>New order!</b> Open the seller dashboard to confirm it.\n\n"
            . $telegram->formatReceipt($order);

        return $telegram->sendMessage($seller->telegram_chat_id, $message);
    }
}