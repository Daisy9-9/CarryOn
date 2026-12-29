<?php

namespace App\Jobs;

use App\Models\Order;
use App\Services\TelegramService;
use Illuminate\Foundation\Bus\Dispatchable;

/**
 * Sends an order receipt to the buyer's Telegram.
 * Dispatched "after response" from checkout, so it never slows down or breaks the order.
 */
class SendOrderReceiptToTelegram
{
    use Dispatchable;

    public function __construct(public int $orderId)
    {
    }

    public function handle(TelegramService $telegram): bool
    {
        $order = Order::find($this->orderId);

        return $order ? $telegram->sendReceipt($order) : false;
    }
}
