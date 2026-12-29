<?php

namespace Tests\Feature;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class OrderApiTest extends TestCase
{
    use RefreshDatabase;

    /** 1x1 PNG (UploadedFile::fake()->image() needs the GD extension, which is not installed) */
    private const PNG_1X1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

    /** 1x1 GIF: a real picture, but not one of the allowed types */
    private const GIF_1X1 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

    protected User $buyer;

    protected function setUp(): void
    {
        parent::setUp();

        // The test database is shared by all test classes and only migrated once, so
        // seed it here (inside this test's transaction, undone after the test) instead
        // of relying on "$seed = true", which only works when this class runs first.
        $this->seed();

        $this->buyer = User::where('phone', '012000001')->firstOrFail();
        Sanctum::actingAs($this->buyer);
    }

    private function orderPayload(array $items): array
    {
        return [
            'full_name' => 'Sokha Dara',
            'phone' => '012 345 678',
            'city' => 'Phnom Penh',
            'address' => 'Street 271, Toul Kork',
            'payment_method' => 'cod',
            'currency' => 'USD',
            'items' => $items,
        ];
    }

    private function oneItem(): array
    {
        return [['product_id' => Product::first()->getKey(), 'quantity' => 1]];
    }

    private function receiptFile(string $name = 'aba-transfer.png', string $base64 = self::PNG_1X1): UploadedFile
    {
        return UploadedFile::fake()->createWithContent($name, base64_decode($base64));
    }

    /** Send a KHQR order as multipart form data (like the real checkout does). */
    private function postKhqrOrder(?UploadedFile $receipt, string $ref = 'CO-KHQR01')
    {
        $payload = $this->orderPayload($this->oneItem());
        $payload['payment_method'] = 'khqr';
        $payload['order_ref'] = $ref;
        if ($receipt) {
            $payload['payment_receipt'] = $receipt;
        }

        return $this->post('/api/v1/orders', $payload, ['Accept' => 'application/json']);
    }

    private function seller(): User
    {
        return User::where('role', User::ROLE_SELLER)->firstOrFail();
    }

    public function test_order_total_uses_database_prices_not_client_prices(): void
    {
        $product = Product::first();

        $response = $this->postJson('/api/v1/orders', $this->orderPayload([[
            'product_id' => $product->getKey(),
            'quantity' => 2,
            'unit_price_usd' => 0.01, // ignored by the server
        ]]));

        $response->assertCreated();
        $subtotal = round($product->price_usd * 2, 2);
        $shipping = $subtotal >= 25 ? 0 : 2.5;

        $this->assertEquals($subtotal + $shipping, (float) $response->json('data.order.total_usd'));
        $this->assertStringStartsWith('CO-', $response->json('data.order_ref'));
    }

    public function test_guest_cannot_place_an_order(): void
    {
        $this->app['auth']->forgetGuards(); // log out the user from setUp

        $this->postJson('/api/v1/orders', $this->orderPayload($this->oneItem()))->assertUnauthorized();
    }

    public function test_seller_account_cannot_place_an_order(): void
    {
        Sanctum::actingAs($this->seller());

        $this->postJson('/api/v1/orders', $this->orderPayload($this->oneItem()))->assertForbidden();
        $this->assertSame(0, Order::count());
    }

    public function test_order_belongs_to_the_logged_in_user_and_shows_in_my_orders(): void
    {
        $ref = $this->postJson('/api/v1/orders', $this->orderPayload($this->oneItem()))
            ->assertCreated()->json('data.order_ref');

        $this->getJson('/api/v1/my/orders')
            ->assertOk()
            ->assertJsonPath('data.0.order_ref', $ref);
    }

    public function test_receipt_is_sent_to_telegram_when_connected(): void
    {
        config(['telegram.bot_token' => 'TEST', 'telegram.bot_username' => 'CarryOnTestBot']);
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => ['message_id' => 1]])]);
        $this->buyer->forceFill(['telegram_chat_id' => '555'])->save();

        $response = $this->postJson('/api/v1/orders', $this->orderPayload($this->oneItem()))
            ->assertCreated()->assertJsonPath('data.receipt_to_telegram', true);

        // "after response" jobs run when the app terminates
        $this->app->terminate();

        Http::assertSent(fn ($request) => str_contains($request->url(), '/sendMessage')
            && $request['chat_id'] === '555'
            && str_contains((string) $request['text'], (string) $response->json('data.order_ref')));
    }

    public function test_order_with_unknown_product_is_rejected(): void
    {
        $this->postJson('/api/v1/orders', $this->orderPayload([
            ['product_id' => 999999, 'quantity' => 1],
        ]))->assertStatus(422)->assertJsonValidationErrors('items.0.product_id');
    }

    public function test_order_with_invalid_size_is_rejected(): void
    {
        $product = Product::whereNotNull('sizes')->first();

        $this->postJson('/api/v1/orders', $this->orderPayload([
            ['product_id' => $product->getKey(), 'quantity' => 1, 'selected_size' => 'XXXL'],
        ]))->assertStatus(422)->assertJsonValidationErrors('items.0.selected_size');
    }

    public function test_empty_order_is_rejected(): void
    {
        $this->postJson('/api/v1/orders', $this->orderPayload([]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('items');
    }

    public function test_unknown_payment_method_is_rejected(): void
    {
        foreach (['card', 'paypal', ''] as $method) {
            $payload = $this->orderPayload($this->oneItem());
            $payload['payment_method'] = $method;

            $this->postJson('/api/v1/orders', $payload)
                ->assertUnprocessable()
                ->assertJsonValidationErrors('payment_method');
        }
    }

    public function test_order_lookup_does_not_expose_phone_or_address(): void
    {
        $ref = $this->postJson('/api/v1/orders', $this->orderPayload($this->oneItem()))->json('data.order_ref');

        $this->getJson("/api/v1/my/orders/{$ref}")
            ->assertOk()
            ->assertJsonMissingPath('data.phone')
            ->assertJsonMissingPath('data.address');
    }

    public function test_per_page_is_capped(): void
    {
        $this->getJson('/api/v1/products?per_page=100000')
            ->assertOk()
            ->assertJsonPath('data.per_page', 100);
    }

    // ------------------------------------------------------------------
    // KHQR payment screenshots
    // ------------------------------------------------------------------

    public function test_khqr_order_requires_a_payment_screenshot(): void
    {
        Storage::fake('local');

        $this->postKhqrOrder(null)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_receipt');

        $this->assertSame(0, Order::count());
    }

    public function test_khqr_order_with_screenshot_is_saved_privately_with_a_random_name(): void
    {
        Storage::fake('local');

        $this->postKhqrOrder($this->receiptFile('aba-transfer.png'))
            ->assertCreated()
            ->assertJsonPath('data.order_ref', 'CO-KHQR01')
            ->assertJsonPath('data.order.payment_method', 'khqr')
            ->assertJsonPath('data.order.payment_receipt_name', 'aba-transfer.png')
            ->assertJsonMissingPath('data.order.payment_receipt_path');

        $order = Order::where('order_ref', 'CO-KHQR01')->firstOrFail();
        Storage::disk('local')->assertExists($order->payment_receipt_path);

        // Stored under a new random name, never the buyer's own file name
        $this->assertStringStartsWith('payment-receipts/', $order->payment_receipt_path);
        $this->assertStringNotContainsString('aba-transfer', $order->payment_receipt_path);
        $this->assertMatchesRegularExpression('#^payment-receipts/[A-Za-z0-9]{40}\.png$#', $order->payment_receipt_path);
    }

    public function test_khqr_screenshot_of_the_wrong_type_is_rejected(): void
    {
        Storage::fake('local');

        $wrongFiles = [
            // A text file pretending to be a picture
            UploadedFile::fake()->createWithContent('receipt.png', 'this is not a picture'),
            // A real picture, but GIF is not allowed
            $this->receiptFile('receipt.gif', self::GIF_1X1),
            // A PDF
            UploadedFile::fake()->createWithContent('receipt.pdf', "%PDF-1.4\n%EOF"),
            // SVG can carry scripts
            UploadedFile::fake()->createWithContent('receipt.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'),
        ];

        foreach ($wrongFiles as $i => $file) {
            $this->postKhqrOrder($file, sprintf('CO-WRONG%d', $i))
                ->assertUnprocessable()
                ->assertJsonValidationErrors('payment_receipt');
        }

        $this->assertSame(0, Order::count());
        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_khqr_screenshot_over_5_mb_is_rejected(): void
    {
        Storage::fake('local');

        $tooBig = UploadedFile::fake()->create('big.png', 5121, 'image/png'); // 5121 KB

        $this->postKhqrOrder($tooBig)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_receipt');
    }

    public function test_cash_on_delivery_ignores_an_attached_file(): void
    {
        Storage::fake('local');

        $payload = $this->orderPayload($this->oneItem());
        $payload['payment_receipt'] = $this->receiptFile();

        $this->post('/api/v1/orders', $payload, ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.order.payment_method', 'cod')
            ->assertJsonPath('data.order.payment_receipt_name', null);

        $this->assertSame([], Storage::disk('local')->allFiles());
    }

    public function test_buyer_can_view_their_own_receipt(): void
    {
        Storage::fake('local');
        $this->postKhqrOrder($this->receiptFile())->assertCreated();

        $response = $this->get('/api/v1/my/orders/CO-KHQR01/receipt')->assertOk();

        $this->assertSame('image/png', $response->headers->get('Content-Type'));
        $this->assertSame('nosniff', $response->headers->get('X-Content-Type-Options'));
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->assertSame(base64_decode(self::PNG_1X1), $response->streamedContent());
    }

    public function test_a_buyer_cannot_view_another_buyers_receipt(): void
    {
        Storage::fake('local');
        $this->postKhqrOrder($this->receiptFile())->assertCreated();

        $otherBuyer = User::factory()->create(['phone' => '012999888']);
        Sanctum::actingAs($otherBuyer);

        // Not their order: it looks as if it does not exist
        $this->getJson('/api/v1/my/orders/CO-KHQR01/receipt')->assertNotFound();
        // And the seller route is closed to buyers
        $this->getJson('/api/v1/seller/orders/CO-KHQR01/receipt')->assertForbidden();
    }

    public function test_guest_cannot_view_a_receipt(): void
    {
        Storage::fake('local');
        $this->postKhqrOrder($this->receiptFile())->assertCreated();

        $this->app['auth']->forgetGuards();

        $this->getJson('/api/v1/my/orders/CO-KHQR01/receipt')->assertUnauthorized();
        $this->getJson('/api/v1/seller/orders/CO-KHQR01/receipt')->assertUnauthorized();
    }

    public function test_seller_can_view_a_receipt(): void
    {
        Storage::fake('local');
        $this->postKhqrOrder($this->receiptFile())->assertCreated();

        Sanctum::actingAs($this->seller());

        $this->getJson('/api/v1/seller/orders?search=CO-KHQR01')
            ->assertOk()
            ->assertJsonPath('data.0.payment_method', 'khqr')
            ->assertJsonPath('data.0.has_receipt', true)
            ->assertJsonMissingPath('data.0.payment_receipt_path');

        $response = $this->get('/api/v1/seller/orders/CO-KHQR01/receipt')->assertOk();
        $this->assertSame('image/png', $response->headers->get('Content-Type'));
        $this->assertSame(base64_decode(self::PNG_1X1), $response->streamedContent());
    }

    public function test_receipt_route_gives_404_for_an_order_without_a_screenshot(): void
    {
        Storage::fake('local');
        $ref = $this->postJson('/api/v1/orders', $this->orderPayload($this->oneItem()))->json('data.order_ref');

        $this->getJson("/api/v1/my/orders/{$ref}/receipt")->assertNotFound();

        Sanctum::actingAs($this->seller());
        $this->getJson("/api/v1/seller/orders/{$ref}/receipt")->assertNotFound();
    }
}
