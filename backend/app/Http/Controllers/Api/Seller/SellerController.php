<?php

namespace App\Http\Controllers\Api\Seller;

use App\Http\Controllers\Api\Concerns\StreamsPaymentReceipt;
use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Services\TelegramService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * Everything the seller dashboard needs. Every route here is protected by
 * auth:sanctum + EnsureSeller (see routes/api.php), so buyers get 403.
 */
class SellerController extends Controller
{
    use StreamsPaymentReceipt;

    /** Order steps, in order. "cancelled" is final and puts the items back in stock. */
    public const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

    /** Which steps an order can move to from each step (orders only move forward). */
    public const NEXT_STATUSES = [
        'pending' => ['confirmed', 'cancelled'],
        'confirmed' => ['shipped', 'cancelled'],
        'shipped' => ['delivered'],
        'delivered' => [],
        'cancelled' => [],
    ];

    /** Products with this many items or fewer show as "low stock". */
    public const LOW_STOCK = 3;

    // ------------------------------------------------------------------
    // Dashboard summary
    // ------------------------------------------------------------------

    public function summary()
    {
        $paid = Order::where('status', '!=', 'cancelled');
        $today = now('Asia/Phnom_Penh')->startOfDay()->utc();

        $byStatus = Order::select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');

        return response()->json([
            'success' => true,
            'data' => [
                'total_sales_usd' => round((float) (clone $paid)->sum('total_usd'), 2),
                'today_sales_usd' => round((float) (clone $paid)->where('created_at', '>=', $today)->sum('total_usd'), 2),
                'orders_total' => Order::count(),
                'items_sold' => (int) DB::table('order_items')
                    ->join('orders', 'orders.id', '=', 'order_items.order_id')
                    ->where('orders.status', '!=', 'cancelled')
                    ->sum('order_items.quantity'),
                'orders_by_status' => collect(self::STATUSES)->mapWithKeys(fn ($s) => [$s => (int) ($byStatus[$s] ?? 0)]),
                'products_total' => Product::withHidden()->count(),
                'products_hidden' => Product::withHidden()->where('is_active', false)->count(),
                'low_stock' => Product::withHidden()
                    ->where('stock', '<=', self::LOW_STOCK)
                    ->orderBy('stock')
                    ->limit(10)
                    ->get(['id', 'name_en', 'stock', 'is_active']),
                'recent_orders' => Order::latest()->limit(5)->get()->map(fn ($o) => $this->orderRow($o)),
            ],
        ]);
    }

    // ------------------------------------------------------------------
    // Orders
    // ------------------------------------------------------------------

    public function orders(Request $request)
    {
        $request->validate([
            'status' => ['nullable', Rule::in(self::STATUSES)],
            'search' => 'nullable|string|max:50',
        ]);

        $query = Order::with('items')->latest();

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('order_ref', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $orders = $query->limit(200)->get();

        return response()->json([
            'success' => true,
            'data' => $orders->map(fn (Order $o) => $this->orderRow($o, true)),
        ]);
    }

    public function updateOrderStatus(Request $request, string $orderRef, TelegramService $telegram)
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(self::STATUSES)],
        ]);

        $order = Order::with('items', 'user')->where('order_ref', $orderRef)->firstOrFail();
        $new = $validated['status'];

        if ($order->status === $new) {
            return response()->json(['success' => true, 'data' => $this->orderRow($order, true)]);
        }
        if (! in_array($new, self::NEXT_STATUSES[$order->status] ?? [], true)) {
            throw ValidationException::withMessages([
                'status' => "An order that is {$order->status} cannot be marked as {$new}.",
            ]);
        }

        DB::transaction(function () use ($order, $new) {
            // Cancelling puts the items back in stock (hidden products too)
            if ($new === 'cancelled') {
                foreach ($order->items as $item) {
                    if ($item->product_id) {
                        Product::withHidden()->whereKey($item->product_id)->increment('stock', $item->quantity);
                    }
                }
            }
            $order->update(['status' => $new]);
        });

        // Tell the buyer on Telegram, after the response, so a slow Telegram never blocks the seller
        $chatId = $order->user?->telegram_chat_id;
        if ($chatId) {
            $message = "📦 Order <code>{$order->order_ref}</code> is now <b>" . ucfirst($new) . '</b>.';
            app()->terminating(fn () => $telegram->sendMessage($chatId, $message));
        }

        return response()->json(['success' => true, 'data' => $this->orderRow($order->fresh('items'), true)]);
    }

    /** Show the KHQR payment screenshot of any order (seller only, see EnsureSeller). */
    public function receipt(string $orderRef)
    {
        $order = Order::where('order_ref', $orderRef)->firstOrFail();

        return $this->receiptResponse($order);
    }

    private function orderRow(Order $order, bool $withItems = false): array
    {
        $row = [
            'order_ref' => $order->order_ref,
            'status' => $order->status,
            'full_name' => $order->full_name,
            'phone' => $order->phone,
            'city' => $order->city,
            'address' => $order->address,
            'payment_method' => $order->payment_method,
            'payment_receipt_name' => $order->payment_receipt_name,
            // Only "is there a screenshot?"; the file itself comes from receipt() below
            'has_receipt' => (bool) $order->payment_receipt_path,
            'subtotal_usd' => (float) $order->subtotal_usd,
            'shipping_fee_usd' => (float) $order->shipping_fee_usd,
            'total_usd' => (float) $order->total_usd,
            'created_at' => $order->created_at,
            'next_statuses' => self::NEXT_STATUSES[$order->status] ?? [],
        ];

        if ($withItems) {
            $row['items'] = $order->items->map(fn ($i) => [
                'product_name' => $i->product_name,
                'quantity' => $i->quantity,
                'selected_size' => $i->selected_size,
                'selected_color' => $i->selected_color,
                'unit_price_usd' => (float) $i->unit_price_usd,
                'total_price_usd' => (float) $i->total_price_usd,
            ]);
        }

        return $row;
    }

    // ------------------------------------------------------------------
    // Products
    // ------------------------------------------------------------------

    public function products()
    {
        return response()->json([
            'success' => true,
            'data' => [
                'products' => Product::withHidden()
                    ->with('category:id,name,name_en,name_km')
                    // Items sold, not counting cancelled orders
                    ->withSum(['orderItems as sold_quantity' => fn ($q) => $q->whereHas(
                        'order',
                        fn ($o) => $o->where('status', '!=', 'cancelled')
                    )], 'quantity')
                    ->orderBy('id')
                    ->get(),
                'categories' => Category::orderBy('id')->get(['id', 'name_en', 'name_km', 'image']),
            ],
        ]);
    }

    public function storeProduct(Request $request)
    {
        $data = $this->validateProduct($request);
        // Khmer colour names: start with the English ones (they can be translated later)
        $data['colors_km'] = $data['colors'];
        $product = Product::create($data + ['rating' => 5, 'reviews_count' => 0]);

        return response()->json(['success' => true, 'data' => $product->load('category:id,name,name_en,name_km')], 201);
    }

    public function updateProduct(Request $request, int $id)
    {
        $product = Product::withHidden()->findOrFail($id);
        $data = $this->validateProduct($request);
        // Keep the Khmer colour names unless the colour list itself changed
        if ($data['colors'] !== ($product->colors ?? [])) {
            $data['colors_km'] = $data['colors'];
        }
        $product->update($data);

        return response()->json(['success' => true, 'data' => $product->fresh()->load('category:id,name,name_en,name_km')]);
    }

    /** Delete a product. If it was ever ordered, it is hidden instead, so old orders stay correct. */
    public function deleteProduct(int $id)
    {
        $product = Product::withHidden()->findOrFail($id);

        if (DB::table('order_items')->where('product_id', $product->id)->exists()) {
            $product->update(['is_active' => false]);

            return response()->json([
                'success' => true,
                'message' => 'This product has orders, so it was hidden instead of deleted.',
                'data' => ['deleted' => false, 'hidden' => true],
            ]);
        }

        $product->delete();

        return response()->json(['success' => true, 'data' => ['deleted' => true, 'hidden' => false]]);
    }

    private function validateProduct(Request $request): array
    {
        $data = $request->validate([
            'category_id' => 'required|integer|exists:categories,id',
            'name_en' => 'required|string|max:120',
            'name_km' => 'nullable|string|max:120',
            'price_usd' => 'required|numeric|min:0.01|max:100000',
            'original_price_usd' => 'nullable|numeric|gte:price_usd|max:100000',
            'stock' => 'required|integer|min:0|max:100000',
            // Only images bundled with the website (/assets/images/...) or a secure https:// link.
            // This blocks tricks like "javascript:..." in the image field.
            'image' => ['required', 'string', 'max:500', 'regex:/^(\/assets\/images\/[\w.\-]+|https:\/\/\S+)$/'],
            // How the photo sits in the shop's product card (see the seller's framing preview)
            'image_crop' => 'nullable|array:fit,positionX,positionY,zoom',
            'image_crop.fit' => 'required_with:image_crop|in:cover,contain',
            'image_crop.positionX' => 'required_with:image_crop|numeric|between:0,100',
            'image_crop.positionY' => 'required_with:image_crop|numeric|between:0,100',
            'image_crop.zoom' => 'required_with:image_crop|numeric|between:1,1.5',
            'sizes' => 'nullable|array|max:20',
            'sizes.*' => 'string|max:50',
            'colors' => 'nullable|array|max:20',
            'colors.*' => 'string|max:50',
            'description' => 'nullable|string|max:2000',
            'description_km' => 'nullable|string|max:2000',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
        ], [
            'image.regex' => 'The image must be one of the shop images or a link starting with https://',
            'original_price_usd.gte' => 'The "before discount" price must be higher than the price.',
        ]);

        $data['name'] = $data['name_en'];
        $data['name_km'] = ($data['name_km'] ?? '') ?: $data['name_en'];
        $data['sizes'] = array_values(array_filter($data['sizes'] ?? []));
        $data['colors'] = array_values(array_filter($data['colors'] ?? []));
        // Store only the four known framing values, as numbers (null = card defaults)
        if (array_key_exists('image_crop', $data) && is_array($data['image_crop'])) {
            $data['image_crop'] = [
                'fit' => $data['image_crop']['fit'],
                'positionX' => round((float) $data['image_crop']['positionX'], 1),
                'positionY' => round((float) $data['image_crop']['positionY'], 1),
                'zoom' => round((float) $data['image_crop']['zoom'], 2),
            ];
        }

        return $data;
    }
}