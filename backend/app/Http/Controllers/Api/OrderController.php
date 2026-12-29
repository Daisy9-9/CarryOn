<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\StreamsPaymentReceipt;
use App\Http\Controllers\Controller;
use App\Jobs\NotifySellerOfNewOrder;
use App\Jobs\SendOrderReceiptToTelegram;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use App\Services\TelegramService;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderController extends Controller
{
    use StreamsPaymentReceipt;

    /** Orders at or above this subtotal (USD) ship for free. Keep in sync with src/utils/format.js */
    public const FREE_SHIPPING_THRESHOLD_USD = 25;

    /** Flat shipping fee (USD) below the threshold. */
    public const SHIPPING_FEE_USD = 2.50;

    /**
     * Create a new checkout order.
     *
     * The client only sends product ids, quantities and options. Names and prices
     * are always read from the database, so a customer cannot change what they pay.
     */
    public function store(Request $request)
    {
        // The shop's seller account manages orders; it never buys from its own shop
        if ($request->user()->role === User::ROLE_SELLER) {
            return response()->json([
                'success' => false,
                'message' => 'The seller account cannot place orders. Please use a buyer account.',
            ], 403);
        }

        $validated = $request->validate([
            'full_name' => 'required|string|max:255',
            'phone' => 'required|string|max:50',
            'city' => 'required|string|max:100',
            'address' => 'required|string|max:255',
            // Cash on delivery, or KHQR (ABA / Bakong) with a transfer screenshot that the
            // seller checks by hand. "card" was never charged, so it is not accepted.
            'payment_method' => 'required|in:cod,khqr',
            // The reference shown under the KHQR code, so the transfer memo matches the order
            'order_ref' => ['nullable', 'string', 'regex:/^CO-[A-Z0-9]{6}$/'],
            // KHQR: a screenshot is required. Cash on delivery: any file sent is ignored.
            // The file must really be a JPG, PNG or WEBP picture (its content is checked,
            // not only its name), at most 5 MB.
            'payment_receipt' => [
                'exclude_unless:payment_method,khqr',
                'required',
                'file',
                'image', // SVG is not accepted (it can hide scripts)
                'mimes:jpg,jpeg,png,webp',
                'mimetypes:image/jpeg,image/png,image/webp',
                'dimensions:min_width=1,min_height=1,max_width=10000,max_height=10000',
                'max:5120',
            ],
            // A random key the browser makes once per checkout; a repeat (double click,
            // network retry) returns the first order instead of creating a second one
            'idempotency_key' => 'nullable|string|min:16|max:64',
            'currency' => 'nullable|string|in:USD,KHR',
            'items' => 'required|array|min:1|max:50',
            'items.*.product_id' => 'required|integer|exists:products,id,is_active,1',
            'items.*.quantity' => 'required|integer|min:1|max:20',
            'items.*.selected_size' => 'nullable|string|max:50',
            'items.*.selected_color' => 'nullable|string|max:50',
        ], [
            'payment_method.in' => 'Please choose cash on delivery or KHQR.',
            'payment_receipt.required' => 'Please upload a screenshot of your KHQR payment.',
            'payment_receipt.image' => 'The payment screenshot must be a JPG, PNG or WEBP picture.',
            'payment_receipt.mimes' => 'The payment screenshot must be a JPG, PNG or WEBP picture.',
            'payment_receipt.mimetypes' => 'The payment screenshot must be a JPG, PNG or WEBP picture.',
            'payment_receipt.dimensions' => 'The payment screenshot could not be read as a picture.',
            'payment_receipt.max' => 'The payment screenshot must be 5 MB or smaller.',
        ]);

        $user = $request->user();

        // Same checkout sent twice? Return the order that was already created.
        if (! empty($validated['idempotency_key'])) {
            $existing = $user->orders()->where('idempotency_key', $validated['idempotency_key'])->first();
            if ($existing) {
                return $this->createdResponse($existing, $user, 200);
            }
        }

        $products = Product::whereIn('id', collect($validated['items'])->pluck('product_id'))
            ->get()
            ->keyBy('id');

        // Make sure the chosen size / colour really exists for that product
        foreach ($validated['items'] as $index => $item) {
            $product = $products[$item['product_id']];
            $size = $item['selected_size'] ?? null;
            $color = $item['selected_color'] ?? null;

            if ($size !== null && ! empty($product->sizes) && ! in_array($size, $product->sizes, true)) {
                throw ValidationException::withMessages([
                    "items.$index.selected_size" => "Size \"$size\" is not available for {$product->name_en}.",
                ]);
            }
            if ($color !== null && ! empty($product->colors) && ! in_array($color, $product->colors, true)) {
                throw ValidationException::withMessages([
                    "items.$index.selected_color" => "Color \"$color\" is not available for {$product->name_en}.",
                ]);
            }
        }

        // Keep the screenshot on the private disk (storage/app/private/payment-receipts).
        // store() gives it a new random file name; the buyer's own file name is only
        // kept as a label for the seller, never used as a path.
        $receipt = $validated['payment_method'] === 'khqr' ? ($validated['payment_receipt'] ?? null) : null;
        unset($validated['payment_receipt']);
        if ($receipt) {
            $validated['payment_receipt_path'] = $receipt->store('payment-receipts', 'local');
            $validated['payment_receipt_name'] = $this->safeFileLabel($receipt->getClientOriginalName());
        }

        try {
            $order = $this->placeOrder($validated, $user);
        } catch (\Throwable $e) {
            // The order was not saved (sold out, duplicate...): do not keep an orphan screenshot
            if (! empty($validated['payment_receipt_path'])) {
                Storage::disk('local')->delete($validated['payment_receipt_path']);
            }
            if (! $e instanceof UniqueConstraintViolationException) {
                throw $e;
            }

            // Two identical requests arrived at the same moment: the first one won
            return $this->createdResponse(
                $user->orders()->where('idempotency_key', $validated['idempotency_key'])->firstOrFail(),
                $user,
                200
            );
        }

        // Send the receipt to the buyer's Telegram after the response is sent,
        // so a slow or failing Telegram API never blocks or breaks checkout.
        if ($user->hasTelegram()) {
            SendOrderReceiptToTelegram::dispatchAfterResponse($order->id);
        }

        // Tell the seller on Telegram that a new order arrived (for every order,
        // not only when the buyer has Telegram)
        NotifySellerOfNewOrder::dispatchAfterResponse($order->id);

        return $this->createdResponse($order, $user, 201);
    }

    /** Check stock, save the order and its lines, and take the items out of stock — all or nothing. */
    private function placeOrder(array $validated, $user): Order
    {
        return DB::transaction(function () use ($validated, $user) {
            // Lock the product rows so two buyers cannot take the last item at the same time
            $locked = Product::whereIn('id', collect($validated['items'])->pluck('product_id'))
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            // Add up the quantity per product (the same bag can be in the cart in two colours)
            $wanted = collect($validated['items'])->groupBy('product_id')->map->sum('quantity');
            foreach ($wanted as $productId => $quantity) {
                $product = $locked[$productId];
                if ($product->stock < $quantity) {
                    $index = collect($validated['items'])->search(fn ($i) => $i['product_id'] == $productId);
                    throw ValidationException::withMessages([
                        "items.$index.quantity" => $product->stock > 0
                            ? "Only {$product->stock} left of {$product->name_en}."
                            : "{$product->name_en} is sold out.",
                    ]);
                }
            }

            $lines = [];
            $subtotal = 0;

            foreach ($validated['items'] as $item) {
                $product = $locked[$item['product_id']];
                $unitPrice = (float) $product->price_usd;
                $lineTotal = round($unitPrice * $item['quantity'], 2);
                $subtotal += $lineTotal;

                $lines[] = [
                    'product_id' => $product->id,
                    'product_name' => $product->name_en ?: $product->name,
                    'quantity' => $item['quantity'],
                    'selected_size' => $item['selected_size'] ?? null,
                    'selected_color' => $item['selected_color'] ?? null,
                    'unit_price_usd' => $unitPrice,
                    'total_price_usd' => $lineTotal,
                ];
            }

            $subtotal = round($subtotal, 2);
            $shipping = $subtotal >= self::FREE_SHIPPING_THRESHOLD_USD ? 0 : self::SHIPPING_FEE_USD;

            $order = Order::create([
                'user_id' => $user->id,
                'order_ref' => $this->generateOrderRef($validated['order_ref'] ?? null),
                'idempotency_key' => $validated['idempotency_key'] ?? null,
                'full_name' => $validated['full_name'],
                'phone' => $validated['phone'],
                'city' => $validated['city'],
                'address' => $validated['address'],
                'payment_method' => $validated['payment_method'],
                'payment_receipt_path' => $validated['payment_receipt_path'] ?? null,
                'payment_receipt_name' => $validated['payment_receipt_name'] ?? null,
                'subtotal_usd' => $subtotal,
                'shipping_fee_usd' => $shipping,
                'total_usd' => $subtotal + $shipping,
                'currency' => $validated['currency'] ?? 'USD',
                'status' => 'pending',
            ]);

            $order->items()->createMany($lines);

            foreach ($wanted as $productId => $quantity) {
                $locked[$productId]->decrement('stock', $quantity);
            }

            return $order;
        });
    }

    private function createdResponse(Order $order, $user, int $status)
    {
        return response()->json([
            'success' => true,
            'message' => 'Order created successfully',
            'data' => [
                'order_ref' => $order->order_ref,
                'order' => $order->load('items'),
                'receipt_to_telegram' => $user->hasTelegram(),
            ],
        ], $status);
    }

    /** Orders of the logged-in user, newest first. */
    public function mine(Request $request)
    {
        $orders = $request->user()->orders()->with('items')->latest()->limit(50)->get();

        return response()->json([
            'success' => true,
            'data' => $orders->map(fn (Order $order) => $this->summary($order)),
        ]);
    }

    /** Send the receipt of one of the user's orders to their Telegram again. */
    public function resendReceipt(Request $request, TelegramService $telegram, string $orderRef)
    {
        $user = $request->user();
        $order = $user->orders()->where('order_ref', $orderRef)->firstOrFail();

        if (! $user->hasTelegram()) {
            return response()->json([
                'success' => false,
                'message' => 'Connect your Telegram account first.',
            ], 409);
        }

        $sent = $telegram->sendReceipt($order);

        return response()->json([
            'success' => $sent,
            'message' => $sent ? 'Receipt sent to Telegram.' : 'Telegram is not reachable right now. Please try again.',
        ], $sent ? 200 : 502);
    }

    /**
     * Look up one of the logged-in user's orders by its reference.
     * Only a summary is returned, without the phone or address.
     */
    public function show(Request $request, string $orderRef)
    {
        // Only the buyer who placed the order can look it up; anyone else gets 404
        $order = $request->user()->orders()->with('items')->where('order_ref', $orderRef)->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $this->summary($order),
        ]);
    }

    /**
     * Show the KHQR payment screenshot of one of the logged-in buyer's own orders.
     * Another buyer's order reference gives 404, as if it did not exist.
     */
    public function receipt(Request $request, string $orderRef)
    {
        $order = $request->user()->orders()->where('order_ref', $orderRef)->firstOrFail();

        return $this->receiptResponse($order);
    }

    /** A short, harmless label from the buyer's file name (never used as a path). */
    private function safeFileLabel(?string $name): ?string
    {
        $name = basename(str_replace('\\', '/', (string) $name));
        $name = preg_replace('/[\x00-\x1F\x7F<>:"\/\\\\|?*]+/u', '', $name) ?? '';
        $name = trim(Str::limit($name, 200, ''));

        return $name !== '' ? $name : null;
    }

    /** Public order shape: no phone or address. */
    private function summary(Order $order): array
    {
        return [
            'order_ref' => $order->order_ref,
            'status' => $order->status,
            'city' => $order->city,
            'payment_method' => $order->payment_method,
            'subtotal_usd' => $order->subtotal_usd,
            'shipping_fee_usd' => $order->shipping_fee_usd,
            'total_usd' => $order->total_usd,
            'receipt_sent_at' => $order->receipt_sent_at,
            'created_at' => $order->created_at,
            'items' => $order->items->map->only([
                'product_id', 'product_name', 'quantity', 'selected_size',
                'selected_color', 'unit_price_usd', 'total_price_usd',
            ]),
        ];
    }

    /**
     * Unique, hard-to-guess reference such as CO-7K2QX9. The reference the browser
     * showed with the KHQR code is kept when it is still free.
     */
    private function generateOrderRef(?string $preferred = null): string
    {
        if ($preferred && ! Order::where('order_ref', $preferred)->exists()) {
            return $preferred;
        }

        do {
            $ref = 'CO-' . strtoupper(Str::random(6));
        } while (Order::where('order_ref', $ref)->exists());

        return $ref;
    }
}