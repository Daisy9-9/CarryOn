<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SellerDashboardTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $phone, string $role, bool $approved = true): User
    {
        $user = new User(['name' => 'Test '.$role, 'phone' => $phone, 'password' => 'secret123']);
        $user->role = $role;
        $user->seller_approved_at = $approved && $role === User::ROLE_SELLER ? now() : null;
        $user->save();

        return $user;
    }

    private function makeProduct(array $overrides = []): Product
    {
        $category = Category::firstOrCreate(['slug' => 'bags'], ['name' => 'Bags', 'name_en' => 'Bags', 'name_km' => 'កាបូប']);

        return Product::create($overrides + [
            'category_id' => $category->id,
            'name' => 'Test bag',
            'name_en' => 'Test bag',
            'price_usd' => 20,
            'stock' => 5,
            'image' => '/assets/images/product_ivory_handbag_1791343050329.jpg',
        ]);
    }

    private function makeOrder(Product $product, string $status = 'pending', int $qty = 2): Order
    {
        $order = Order::create([
            'order_ref' => 'CO-'.random_int(100000, 999999),
            'full_name' => 'Buyer', 'phone' => '012345678', 'city' => 'Phnom Penh', 'address' => 'St 1',
            'payment_method' => 'cod', 'subtotal_usd' => 40, 'shipping_fee_usd' => 0, 'total_usd' => 40,
            'status' => $status,
        ]);
        $order->items()->create([
            'product_id' => $product->id, 'product_name' => $product->name_en, 'quantity' => $qty,
            'unit_price_usd' => 20, 'total_price_usd' => 20 * $qty,
        ]);

        return $order;
    }

    public function test_buyers_and_unapproved_sellers_cannot_use_the_dashboard(): void
    {
        Sanctum::actingAs($this->makeUser('011111111', User::ROLE_BUYER));
        $this->getJson('/api/v1/seller/summary')->assertForbidden();

        Sanctum::actingAs($this->makeUser('011111112', User::ROLE_SELLER, approved: false));
        $this->getJson('/api/v1/seller/summary')->assertForbidden();
    }

    public function test_summary_counts_sales_and_items_sold(): void
    {
        Sanctum::actingAs($this->makeUser('011111113', User::ROLE_SELLER));
        $product = $this->makeProduct();
        $this->makeOrder($product, 'pending', 2);
        $this->makeOrder($product, 'cancelled', 5);

        $this->getJson('/api/v1/seller/summary')
            ->assertOk()
            ->assertJsonPath('data.orders_total', 2)
            ->assertJsonPath('data.items_sold', 2)
            ->assertJsonPath('data.total_sales_usd', 40)
            ->assertJsonPath('data.orders_by_status.pending', 1);
    }

    public function test_hidden_products_leave_the_shop_but_stay_in_the_dashboard(): void
    {
        Sanctum::actingAs($this->makeUser('011111114', User::ROLE_SELLER));
        $product = $this->makeProduct(['is_active' => false]);

        $this->getJson('/api/v1/products')->assertOk()->assertJsonCount(0, 'data.data');
        $this->getJson("/api/v1/products/{$product->id}")->assertNotFound();

        $this->getJson('/api/v1/seller/products')
            ->assertOk()
            ->assertJsonPath('data.products.0.id', $product->id)
            ->assertJsonPath('data.products.0.is_active', false);
    }

    public function test_seller_can_create_update_and_delete_products(): void
    {
        Sanctum::actingAs($this->makeUser('011111115', User::ROLE_SELLER));
        $category = Category::create(['name' => 'Shoes', 'name_en' => 'Shoes', 'slug' => 'shoes']);

        $payload = [
            'category_id' => $category->id,
            'name_en' => 'Loafers',
            'price_usd' => 30,
            'stock' => 4,
            'image' => 'https://example.com/loafers.jpg',
            'sizes' => ['38', '39'],
            'colors' => ['Black'],
            'is_featured' => false,
            'is_active' => true,
        ];
        $id = $this->postJson('/api/v1/seller/products', $payload)->assertCreated()->json('data.id');

        $this->putJson("/api/v1/seller/products/{$id}", ['price_usd' => 25] + $payload)
            ->assertOk()
            ->assertJsonPath('data.price_usd', 25);

        $this->postJson('/api/v1/seller/products', ['image' => 'javascript:alert(1)'] + $payload)
            ->assertUnprocessable();

        $this->deleteJson("/api/v1/seller/products/{$id}")->assertOk()->assertJsonPath('data.deleted', true);
        $this->assertNull(Product::withHidden()->find($id));
    }

    public function test_seller_can_save_photo_framing_for_the_product_card(): void
    {
        Sanctum::actingAs($this->makeUser('011111118', User::ROLE_SELLER));
        $category = Category::create(['name' => 'Bags', 'name_en' => 'Bags', 'slug' => 'bags']);

        $payload = [
            'category_id' => $category->id,
            'name_en' => 'Tote',
            'price_usd' => 40,
            'stock' => 3,
            'image' => 'https://example.com/tote.jpg',
            'image_crop' => ['fit' => 'contain', 'positionX' => 50, 'positionY' => 20, 'zoom' => 1.25],
        ];
        $id = $this->postJson('/api/v1/seller/products', $payload)
            ->assertCreated()
            ->assertJsonPath('data.image_crop.fit', 'contain')
            ->assertJsonPath('data.image_crop.positionY', 20)
            ->json('data.id');

        // The shop sees the same framing
        $this->getJson("/api/v1/products/{$id}")->assertJsonPath('data.image_crop.zoom', 1.25);

        // Saving without image_crop (an older form) keeps the framing
        $this->putJson("/api/v1/seller/products/{$id}", array_diff_key($payload, ['image_crop' => 1]))
            ->assertOk()
            ->assertJsonPath('data.image_crop.fit', 'contain');

        // Out-of-range or unknown values are refused
        foreach ([['zoom' => 3], ['fit' => 'stretch'], ['positionX' => 140]] as $bad) {
            $this->putJson("/api/v1/seller/products/{$id}", ['image_crop' => $bad + $payload['image_crop']] + $payload)
                ->assertUnprocessable();
        }
        $this->putJson("/api/v1/seller/products/{$id}", ['image_crop' => $payload['image_crop'] + ['extra' => 1]] + $payload)
            ->assertUnprocessable();

        // Null resets to the card defaults
        $this->putJson("/api/v1/seller/products/{$id}", ['image_crop' => null] + $payload)
            ->assertOk()
            ->assertJsonPath('data.image_crop', null);
    }

    public function test_ordered_product_is_hidden_instead_of_deleted(): void
    {
        Sanctum::actingAs($this->makeUser('011111116', User::ROLE_SELLER));
        $product = $this->makeProduct();
        $this->makeOrder($product);

        $this->deleteJson("/api/v1/seller/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.hidden', true);
        $this->assertFalse(Product::withHidden()->find($product->id)->is_active);
    }

    public function test_order_status_moves_forward_and_cancel_restocks(): void
    {
        Sanctum::actingAs($this->makeUser('011111117', User::ROLE_SELLER));
        $product = $this->makeProduct(['stock' => 5]);
        $order = $this->makeOrder($product, 'pending', 2);
        $url = "/api/v1/seller/orders/{$order->order_ref}/status";

        $this->patchJson($url, ['status' => 'delivered'])->assertUnprocessable();

        $this->patchJson($url, ['status' => 'confirmed'])
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed')
            ->assertJsonPath('data.next_statuses', ['shipped', 'cancelled']);

        $this->patchJson($url, ['status' => 'cancelled'])->assertOk();
        $this->assertSame(7, $product->fresh()->stock);

        $this->patchJson($url, ['status' => 'pending'])->assertUnprocessable();
    }
}
