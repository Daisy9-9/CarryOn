<?php

/*
|--------------------------------------------------------------------------
| Telegram bot (order receipts)
|--------------------------------------------------------------------------
|
| 1. Create a bot with @BotFather on Telegram and copy the token.
| 2. Put these in backend/.env:
|      TELEGRAM_BOT_TOKEN=123456:ABC...
|      TELEGRAM_BOT_USERNAME=CarryOnShopBot     (without @)
| 3. Run the bot:  php artisan telegram:poll   (keep it running, works on localhost)
|    On a real server you can use a webhook instead: php artisan telegram:set-webhook
|
*/

return [
    'bot_token' => env('TELEGRAM_BOT_TOKEN'),

    'bot_username' => env('TELEGRAM_BOT_USERNAME'),

    // Only needed for webhook mode: Telegram sends it back in a header so we know it's really Telegram
    'webhook_secret' => env('TELEGRAM_WEBHOOK_SECRET'),

    // How long a "Connect Telegram" link stays valid
    'link_ttl_minutes' => (int) env('TELEGRAM_LINK_TTL_MINUTES', 10),

    // Set to false ONLY for local development if PHP on Windows shows
    // "cURL error 60: SSL certificate problem". It is ALWAYS on in production,
    // whatever .env says, because without it the bot token could be stolen.
    'verify_ssl' => env('APP_ENV') === 'production' ? true : (bool) env('TELEGRAM_VERIFY_SSL', true),

    'shop_name' => env('APP_NAME_SHOP', 'CarryOn Bag&More'),
];