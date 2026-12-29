<?php

namespace App\Console\Commands;

use App\Services\TelegramService;
use Illuminate\Console\Command;
use Throwable;

/**
 * Runs the Telegram bot on your own computer (no public URL needed).
 * Keep it open in its own terminal:  php artisan telegram:poll
 */
class TelegramPoll extends Command
{
    protected $signature = 'telegram:poll {--once : Handle waiting messages once and exit}';

    protected $description = 'Receive Telegram bot messages by long polling (for localhost / development)';

    public function handle(TelegramService $telegram): int
    {
        if (! $telegram->isConfigured()) {
            $this->error('Set TELEGRAM_BOT_TOKEN and TELEGRAM_BOT_USERNAME in backend/.env first.');
            return self::FAILURE;
        }

        $me = $telegram->call('getMe');
        if (! $me) {
            $this->error('Could not reach Telegram. Check the bot token and your internet connection.');
            $this->line('On Windows, "cURL error 60" means PHP has no SSL certificates: see README (TELEGRAM_VERIFY_SSL).');
            return self::FAILURE;
        }

        // Polling and webhooks can't be used at the same time
        $telegram->call('deleteWebhook');

        $this->info("🤖 @{$me['username']} is running. Press Ctrl+C to stop.");

        $offset = 0;
        do {
            $updates = $telegram->call('getUpdates', [
                'offset' => $offset,
                'timeout' => $this->option('once') ? 0 : 25,
                'allowed_updates' => ['message'],
            ], 35) ?? [];

            foreach ($updates as $update) {
                $offset = $update['update_id'] + 1;
                $text = $update['message']['text'] ?? '';
                $this->line('  ← ' . now()->format('H:i:s') . ' ' . mb_strimwidth($text, 0, 40, '…'));

                try {
                    $telegram->handleUpdate($update);
                } catch (Throwable $e) {
                    $this->error('  Failed to handle message: ' . $e->getMessage());
                    report($e);
                }
            }

            if ($updates === [] && ! $this->option('once')) {
                usleep(300_000); // network hiccup or empty poll: small pause before retrying
            }
        } while (! $this->option('once'));

        // Confirm the last handled update so it is not delivered again next time
        if ($offset > 0) {
            $telegram->call('getUpdates', ['offset' => $offset, 'timeout' => 0]);
        }

        return self::SUCCESS;
    }
}
