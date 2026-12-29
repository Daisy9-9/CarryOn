<?php

/*
|--------------------------------------------------------------------------
| Sanctum (login tokens) for CarryOn
|--------------------------------------------------------------------------
|
| CarryOn logs in with Bearer tokens only (no cookies), so "stateful" domains
| and the session guard are turned off.
|
| Tokens EXPIRE: by default 7 days (10080 minutes) after login. Change it with
| SANCTUM_EXPIRATION in .env. After that the website logs the user out and they
| log in again. Old expired tokens are deleted every day by the scheduler
| (routes/console.php → sanctum:prune-expired).
|
*/

return [

    'stateful' => array_filter(explode(',', (string) env('SANCTUM_STATEFUL_DOMAINS', ''))),

    // Empty = only Bearer tokens are accepted (no session login)
    'guard' => [],

    // Minutes until a login token stops working (null would mean "never" — not safe)
    'expiration' => (int) env('SANCTUM_EXPIRATION', 10080),

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', 'carryon_'),

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],

];