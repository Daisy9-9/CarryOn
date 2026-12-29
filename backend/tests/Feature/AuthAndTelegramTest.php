<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\TelegramService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AuthAndTelegramTest extends TestCase
{
    use RefreshDatabase;

    /** Asking for "seller" when signing up is ignored: new accounts are always buyers. */
    public function test_register_with_phone_returns_token_and_is_always_a_buyer(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Sokha',
            'phone' => '+855 12 345 678',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'role' => 'seller',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.user.phone', '012345678') // normalized
            ->assertJsonPath('data.user.role', 'buyer')
            ->assertJsonPath('data.user.telegram_connected', false);

        $this->assertNotEmpty($response->json('data.token'));
    }

    public function test_register_rejects_invalid_role_and_duplicate_phone(): void
    {
        User::factory()->create(['phone' => '012345678']);

        $this->postJson('/api/v1/auth/register', [
            'name' => 'Dara',
            'phone' => '012 345 678',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
            'role' => 'admin',
        ])->assertStatus(422)->assertJsonValidationErrors(['phone', 'role']);
    }

    public function test_login_with_phone_and_password(): void
    {
        User::factory()->create(['phone' => '012345678', 'password' => 'secret123', 'role' => 'buyer']);

        $this->postJson('/api/v1/auth/login', ['phone' => '012-345-678', 'password' => 'wrong'])
            ->assertStatus(422);

        $token = $this->postJson('/api/v1/auth/login', ['phone' => '012-345-678', 'password' => 'secret123'])
            ->assertOk()
            ->json('data.token');

        $this->withToken($token)->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.phone', '012345678');
    }

    public function test_telegram_link_and_bot_start_connects_the_account(): void
    {
        config(['telegram.bot_token' => 'TEST', 'telegram.bot_username' => 'CarryOnTestBot']);
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => []])]);

        $user = User::factory()->create(['phone' => '012345678', 'role' => 'buyer']);
        Sanctum::actingAs($user);

        $url = $this->postJson('/api/v1/telegram/link')->assertOk()->json('data.url');
        $this->assertStringStartsWith('https://t.me/CarryOnTestBot?start=', $url);
        $token = substr($url, strpos($url, '=') + 1);

        // Simulate the user pressing "Start" in the bot
        app(TelegramService::class)->handleUpdate([
            'update_id' => 1,
            'message' => [
                'text' => "/start {$token}",
                'chat' => ['id' => 777, 'type' => 'private'],
                'from' => ['id' => 777, 'username' => 'sokha'],
            ],
        ]);

        $user->refresh();
        $this->assertSame('777', $user->telegram_chat_id);
        $this->assertNull($user->telegram_link_token); // one-time link

        $this->getJson('/api/v1/auth/me')->assertJsonPath('data.telegram_connected', true);

        $this->deleteJson('/api/v1/telegram/link')->assertOk();
        $this->assertNull($user->fresh()->telegram_chat_id);
    }

    public function test_expired_link_does_not_connect(): void
    {
        config(['telegram.bot_token' => 'TEST', 'telegram.bot_username' => 'CarryOnTestBot']);
        Http::fake(['api.telegram.org/*' => Http::response(['ok' => true, 'result' => []])]);

        $user = User::factory()->create(['phone' => '012345678']);
        $user->forceFill([
            'telegram_link_token' => 'expiredtoken',
            'telegram_link_expires_at' => now()->subMinute(),
        ])->save();

        app(TelegramService::class)->handleUpdate([
            'update_id' => 1,
            'message' => [
                'text' => '/start expiredtoken',
                'chat' => ['id' => 777, 'type' => 'private'],
                'from' => ['id' => 777],
            ],
        ]);

        $this->assertNull($user->fresh()->telegram_chat_id);
    }

    public function test_webhook_requires_secret(): void
    {
        config(['telegram.webhook_secret' => 'right-secret']);

        $this->postJson('/api/v1/telegram/webhook', [], ['X-Telegram-Bot-Api-Secret-Token' => 'wrong'])
            ->assertNotFound();
    }
}
