# CarryOn — Bag&More (Full Stack)

An online boutique for handbags, shoes and bag charms, built for customers in Cambodia.

- **Frontend:** React 19, Tailwind CSS 4, Vite (this folder)
- **Backend:** PHP 8.2+ / Laravel REST API with Sanctum tokens (`backend-laravel/`)
- English / Khmer, light / dark theme, prices in USD or KHR
- **Anyone can browse.** Adding to cart or buying requires an account (phone + password)
- **Two roles:** Buyer and Seller (chosen at sign-up; seller tools come later)
- **Telegram receipts:** users connect Telegram once, then every order receipt is sent to
  their chat, so they always have a copy even if they lose their phone or the website data

## Tech Stack

- **Frontend:** React (Vite)
- **Backend:** Laravel (PHP)

## What you need to run

| Terminal | Folder       | Command                         | What it is                              |
| -------- | ------------ | ------------------------------- | --------------------------------------- |
| 1        | `backend`    | `php artisan serve --port=8000` | Laravel API                             |
| 2        | `backend`    | `php artisan telegram:poll`     | Telegram bot (only if you use Telegram) |
| 3        | project root | `npm run dev`                   | Website at http://localhost:3000        |

## 1. Backend (first time)

Requires PHP >= 8.2 (with `pdo_sqlite` and `sqlite3` enabled in `php.ini`) and Composer.

**macOS / Linux / Git Bash:**

```bash
bash backend-laravel/setup.sh
```

**Windows CMD / PowerShell:**

```cmd
composer create-project laravel/laravel backend
cd backend
php artisan install:api --no-interaction
cd ..
xcopy /E /Y backend-laravel\app backend\app\
xcopy /E /Y backend-laravel\database backend\database\
xcopy /E /Y backend-laravel\config backend\config\
xcopy /E /Y backend-laravel\tests backend\tests\
copy /Y backend-laravel\routes\api.php backend\routes\api.php
cd backend
type nul > database\database.sqlite
php artisan key:generate
php artisan migrate:fresh --seed
```

**Updating an existing `backend` folder** (after you get a new version of this project):
run the `xcopy` / `copy` lines again, then `php artisan migrate:fresh --seed`
(this resets the database).

Demo accounts created by the seeder (password `carryon123`):

| Phone     | Role   |
| --------- | ------ |
| 012000001 | Buyer  |
| 012000002 | Seller |

## 2. Telegram receipts (optional but recommended)

1. In Telegram, open **@BotFather**, send `/newbot`, choose a name and a username
   ending in `bot` (e.g. `CarryOnShopBot`). Copy the **token** it gives you.
2. Add these lines to `backend/.env`:
   ```
   TELEGRAM_BOT_TOKEN=123456789:AA...your-token...
   TELEGRAM_BOT_USERNAME=CarryOnShopBot
   ```
3. Start the bot in its own terminal and keep it open:
   ```
   cd backend
   php artisan telegram:poll
   ```
4. On the website: log in → **Account** → **Connect Telegram** → press **Start** in the bot.
   The account page shows "Receipts are sent to your Telegram" within a few seconds.

Bot commands for users: `/orders` (latest orders), `/receipt CO-XXXXXX` (get a receipt
again), `/unlink` (stop receipts).

**Windows "cURL error 60: SSL certificate problem":** PHP on Windows often has no
certificate list. Best fix: download `cacert.pem` from https://curl.se/docs/caextract.html
and set `curl.cainfo` and `openssl.cafile` to its path in `php.ini`.
For local testing only you can instead add `TELEGRAM_VERIFY_SSL=false` to `backend/.env`.

**On a real server** (public HTTPS), use a webhook instead of `telegram:poll`:
set `TELEGRAM_WEBHOOK_SECRET=some-long-random-text` in `.env`, then run
`php artisan telegram:set-webhook https://your-api-domain.com`.

## 3. Frontend

```bash
npm install
cp .env.example .env     # Windows CMD: copy .env.example .env
npm run dev              # http://localhost:3000
```

**Demo mode:** if `VITE_API_BASE_URL` is empty, the site runs without the backend:
products come from `src/data/mockData.js`, accounts are saved only in that browser,
and Telegram is not available.

## API

Base URL: `http://127.0.0.1:8000/api/v1`. Protected routes need the header
`Authorization: Bearer <token>` (returned by register / login).

| Method        | Endpoint                                            | Login         | Notes                                                                 |
| ------------- | --------------------------------------------------- | ------------- | --------------------------------------------------------------------- |
| GET           | `/categories`, `/categories/{slug}`                 |               |                                                                       |
| GET           | `/products`, `/products/featured`, `/products/{id}` |               | `per_page` ≤ 100                                                      |
| POST          | `/auth/register`                                    |               | name, phone, password, password_confirmation, role (`buyer`/`seller`) |
| POST          | `/auth/login`                                       |               | phone, password                                                       |
| GET           | `/auth/me`                                          | ✔             | includes `telegram_connected`                                         |
| POST          | `/auth/logout`                                      | ✔             |                                                                       |
| POST          | `/orders`                                           | ✔             | prices calculated on the server; receipt sent to Telegram             |
| GET           | `/my/orders`                                        | ✔             |                                                                       |
| POST          | `/my/orders/{ref}/telegram`                         | ✔             | send a receipt again                                                  |
| POST / DELETE | `/telegram/link`                                    | ✔             | get a connect link / disconnect                                       |
| GET           | `/orders/{ref}`                                     |               | summary without phone or address                                      |
| POST          | `/newsletter/subscribe`                             |               |                                                                       |
| POST          | `/telegram/webhook`                                 | secret header | production only                                                       |

## Tests

```bash
cd backend
php artisan test
```

## Pricing rules

Free delivery from **$25**, otherwise **$2.50**. KHR prices use a display rate of
4,100 ៛ per USD. These values live in `src/utils/format.js` (display) and
`OrderController.php` (the real total) — change both together.

## Structure

```
src/
├── components/   Header, Hero, Products, Cart, Checkout, AuthModal (login/register), AccountModal
├── data/         mockData.js (fallback catalog, also used to generate the seeder)
├── hooks/        usePersistentState.js (localStorage)
├── i18n/         translations.js (EN / KM)
├── services/     api.js (Laravel connector, login token, demo mode)
├── utils/        format.js (prices, shipping, cart keys), assets.js
└── assets/       images
backend-laravel/
├── app/Http/Controllers/Api/   Auth, Product, Category, Order, Telegram, Newsletter
├── app/Services/TelegramService.php   bot messages, linking, receipt text
├── app/Console/Commands/       telegram:poll, telegram:set-webhook
├── app/Models/                 User (phone, role, telegram), Order, Product, ...
├── config/                     cors.php, telegram.php
├── database/                   migrations + seeder (12 products, 2 demo accounts)
├── routes/api.php
└── tests/Feature/              order, auth and Telegram tests
```
