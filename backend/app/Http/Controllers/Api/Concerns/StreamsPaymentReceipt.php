<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\Order;
use Illuminate\Support\Facades\Storage;

/**
 * Sends a KHQR payment screenshot from the private disk (storage/app/private).
 *
 * The file is never in public/, so it has no URL of its own: the only way to see it
 * is through a logged-in API route that first checks who is asking.
 */
trait StreamsPaymentReceipt
{
    /** File types a receipt may be stored as, with the type the browser is told. */
    private const RECEIPT_TYPES = [
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png' => 'image/png',
        'webp' => 'image/webp',
    ];

    private function receiptResponse(Order $order)
    {
        $path = $order->payment_receipt_path;
        $disk = Storage::disk('local');

        // Only files inside our receipts folder, and only if they still exist
        if (! $path || ! str_starts_with($path, 'payment-receipts/') || str_contains($path, '..') || ! $disk->exists($path)) {
            return response()->json(['success' => false, 'message' => 'This order has no payment screenshot.'], 404);
        }

        $extension = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        $mime = self::RECEIPT_TYPES[$extension] ?? null;
        if (! $mime) {
            return response()->json(['success' => false, 'message' => 'This order has no payment screenshot.'], 404);
        }

        return $disk->response($path, "receipt-{$order->order_ref}.{$extension}", [
            'Content-Type' => $mime,
            // Stops the browser from guessing a different (dangerous) file type
            'X-Content-Type-Options' => 'nosniff',
            // Receipts are private: never keep a copy in shared caches
            'Cache-Control' => 'private, no-store, max-age=0',
            'Content-Security-Policy' => "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
        ], 'inline');
    }
}
