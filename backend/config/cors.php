<?php

/*
|--------------------------------------------------------------------------
| CORS for the CarryOn React frontend
|--------------------------------------------------------------------------
|
| Set FRONTEND_URL in .env to your deployed frontend (comma-separate several).
| Logins use Bearer tokens in the Authorization header (no cookies),
| so credentials are not needed.
|
*/

return [
    'paths' => ['api/*'],

    'allowed_methods' => ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],

    'allowed_origins' => array_map('trim', explode(',', env('FRONTEND_URL', 'http://localhost:3000,http://127.0.0.1:3000'))),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['Content-Type', 'Accept', 'Authorization', 'X-Requested-With'],

    'exposed_headers' => [],

    'max_age' => 3600,

    'supports_credentials' => false,
];
