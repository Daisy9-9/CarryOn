<?php

namespace App\Console\Commands;

use App\Services\TelegramService;
use Illuminate\Console\Command;

/**
 * For a deployed server with HTTPS: let Telegram push messages to the API
 * instead of running telegram:poll.
 *   php artisan telegram:set-webhook https://api.your-domain.com
 */
class TelegramSetWebhook extends Command
{
    protected $signature = 'telegram:set-webhook {base_url : Public HTTPS URL of this API, e.g. https://api.example.com}';

    protected $description = 'Register the Telegram webhook (production)';

    public function handle(TelegramService $telegram): int
    {
        $secret = config('telegram.webhook_secret');
        if (! $secret) {
            $this->error('Set TELEGRAM_WEBHOOK_SECRET in .env first (any long random text).');
            return self::FAILURE;
        }

        $url = rtrim($this->argument('base_url'), '/') . '/api/v1/telegram/webhook';

        $ok = $telegram->call('setWebhook', [
            'url' => $url,
            'secret_token' => $secret,
            'allowed_updates' => ['message'],
        ]);

        if ($ok === null) {
            $this->error('Telegram rejected the webhook. The URL must be public HTTPS.');
            return self::FAILURE;
        }

        $this->info("Webhook set: {$url}");
        return self::SUCCESS;
    }
}
