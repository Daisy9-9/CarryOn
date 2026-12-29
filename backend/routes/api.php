<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\NewsletterController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\TelegramController;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\Seller\SellerController;
use App\Http\Middleware\EnsureSeller;

/*
|--------------------------------------------------------------------------
| CarryOn E-Commerce API (React + Laravel)
|--------------------------------------------------------------------------
|
| All routes are prefixed with /api/v1.
| Public: browsing the catalog. Login required (Bearer token): cart checkout,
| my orders, Telegram connection.
|
*/

Route::prefix('v1')->middleware(SecurityHeaders::class)->group(function () {
    // ---- Public: anyone can browse ----
    Route::get('/categories', [CategoryController::class, 'index']);
    Route::get('/categories/{slug}', [CategoryController::class, 'show']);

    Route::get('/products', [ProductController::class, 'index']);
    Route::get('/products/featured', [ProductController::class, 'featured']);
    Route::get('/products/{id}', [ProductController::class, 'show'])->whereNumber('id');

    Route::post('/newsletter/subscribe', [NewsletterController::class, 'subscribe'])
        ->middleware('throttle:5,1');

    // ---- Accounts (phone + password) ----
    Route::post('/auth/register', [AuthController::class, 'register'])->middleware('throttle:5,1');
    Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('/auth/forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:3,1');
    Route::post('/auth/reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:10,1');

    // ---- Telegram webhook (production only; protected by a secret header) ----
    Route::post('/telegram/webhook', [TelegramController::class, 'webhook']);

    // ---- Logged-in users only ----
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthController::class, 'me']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);

        Route::post('/orders', [OrderController::class, 'store'])->middleware('throttle:10,1');
        Route::get('/my/orders', [OrderController::class, 'mine']);
        Route::get('/my/orders/{orderRef}', [OrderController::class, 'show']);
        Route::post('/my/orders/{orderRef}/telegram', [OrderController::class, 'resendReceipt'])
            ->middleware('throttle:5,1');
        // The buyer's own KHQR payment screenshot (streamed from the private disk)
        Route::get('/my/orders/{orderRef}/receipt', [OrderController::class, 'receipt'])
            ->middleware('throttle:30,1');

        Route::post('/telegram/link', [TelegramController::class, 'createLink'])->middleware('throttle:10,1');
        Route::delete('/telegram/link', [TelegramController::class, 'unlink']);

        // ---- Seller dashboard (the shop's one seller account only) ----
        Route::prefix('seller')->middleware(EnsureSeller::class)->group(function () {
            Route::get('/summary', [SellerController::class, 'summary']);

            Route::get('/orders', [SellerController::class, 'orders']);
            Route::patch('/orders/{orderRef}/status', [SellerController::class, 'updateOrderStatus']);
            // Any order's KHQR payment screenshot (streamed from the private disk)
            Route::get('/orders/{orderRef}/receipt', [SellerController::class, 'receipt']);

            Route::get('/products', [SellerController::class, 'products']);
            Route::post('/products', [SellerController::class, 'storeProduct']);
            Route::put('/products/{id}', [SellerController::class, 'updateProduct'])->whereNumber('id');
            Route::delete('/products/{id}', [SellerController::class, 'deleteProduct'])->whereNumber('id');
        });
    });
});