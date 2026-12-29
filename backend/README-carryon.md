# CarryOn — Laravel API

REST API for the CarryOn React frontend (PHP 8.2+, Laravel 11+, Sanctum tokens).

See the main README for setup, Telegram bot instructions and the full endpoint list.

## Files

```
backend-laravel/
├── app/
│   ├── Http/Controllers/Api/
│   │   ├── ProductController.php     # Catalog, search, sorting, featured (page size capped at 100)
│   │   ├── CategoryController.php    # Categories with product counts
│   │   ├── AuthController.php        # Register / login with phone + password, roles
│   │   ├── OrderController.php       # Checkout (login required), my orders, resend receipt
│   │   ├── TelegramController.php    # Connect link, disconnect, webhook
│   │   └── NewsletterController.php  # Saves newsletter emails
│   ├── Services/TelegramService.php  # Bot API calls, /start linking, receipt formatting
│   ├── Jobs/SendOrderReceiptToTelegram.php
│   ├── Console/Commands/             # telegram:poll, telegram:set-webhook
│   ├── Support/Phone.php             # Cambodian phone normalization
│   └── Models/                       # User, Category, Product, Order, OrderItem, NewsletterSubscriber
├── config/cors.php                   # Allowed frontend origins (FRONTEND_URL in .env)
├── config/telegram.php               # Bot token / username / webhook secret
├── database/
│   ├── migrations/                   # Shop tables, newsletter, user phone/role/telegram
│   └── seeders/DatabaseSeeder.php    # 3 categories, 12 products, 2 demo accounts
├── routes/api.php                    # /api/v1/... with rate limits on write endpoints
└── tests/Feature/                    # Order, auth and Telegram tests
```

## Setup

The easiest way is the script, which creates a fresh Laravel app in `../backend`
and copies these files into it:

```bash
bash backend-laravel/setup.sh
cd backend
php artisan serve --port=8000
php artisan test
```

To use MySQL instead of SQLite, set `DB_CONNECTION=mysql` and the `DB_*` values in
`backend/.env`, then run `php artisan migrate:fresh --seed`.

## Security notes

- Passwords are hashed; logins return a Sanctum token sent as `Authorization: Bearer ...`.
- Telegram connect links are one-time and expire after 10 minutes. Users must press
  Start in the bot themselves, so nobody can link someone else's chat by guessing.
- Receipts are sent after the HTTP response, so Telegram being slow or down never
  breaks checkout.

- `POST /orders` accepts only product ids, quantities, size and colour.
  Product names and prices are read from the database, and the chosen size and colour
  must exist on the product.
- `GET /orders/{ref}` returns an order summary without the customer's phone or address.
  References are random (`CO-XXXXXX`).
- Write endpoints are rate limited (`throttle` middleware).
- CORS only allows the origins in `FRONTEND_URL`; no cookies or credentials are used.

## Regenerating the seeder

The seeder mirrors `src/data/mockData.js`. If you change the mock catalog, update the
seeder to match so the shop looks the same with and without the API.
