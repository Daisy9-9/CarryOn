<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\TelegramService;
use Illuminate\Http\Request;

class TelegramController extends Controller
{
    public function __construct(private TelegramService $telegram)
    {
    }

    /**
     * Get a one-time "Connect Telegram" link for the logged-in user.
     * The user opens it, presses Start in the bot, and the bot links their chat.
     */
    public function createLink(Request $request)
    {
        if (! $this->telegram->isConfigured()) {
            return response()->json([
                'success' => false,
                'message' => 'Telegram is not set up on the server yet (TELEGRAM_BOT_TOKEN / TELEGRAM_BOT_USERNAME).',
            ], 503);
        }

        return response()->json([
            'success' => true,
            'data' => $this->telegram->createLink($request->user()),
        ]);
    }

    /** Disconnect Telegram from the logged-in user's account. */
    public function unlink(Request $request)
    {
        $user = $request->user();
        $chatId = $user->telegram_chat_id;

        $this->telegram->unlink($user);

        if ($chatId) {
            $this->telegram->sendMessage($chatId, '👋 Telegram was disconnected from your CarryOn account.');
        }

        return response()->json(['success' => true, 'data' => $user->fresh()->toApi()]);
    }

    /**
     * Webhook endpoint (production only). Telegram calls this for every message to the bot.
     * Protected by the secret header set with `php artisan telegram:set-webhook`.
     */
    public function webhook(Request $request)
    {
        $secret = config('telegram.webhook_secret');

        if (! $secret || ! hash_equals($secret, (string) $request->header('X-Telegram-Bot-Api-Secret-Token'))) {
            abort(404);
        }

        $this->telegram->handleUpdate($request->all());

        return response()->json(['ok' => true]);
    }
}
