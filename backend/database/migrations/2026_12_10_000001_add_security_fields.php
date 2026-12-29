<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Security fixes:
 * - sellers must be approved by an admin before they get seller powers
 * - "forgot password" codes sent to the user's Telegram (stored hashed, expire, limited attempts)
 * - stock per product, so sold-out products cannot be ordered
 * - an "idempotency key" per order, so a double click cannot create the same order twice
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('seller_approved_at')->nullable()->after('role');
            $table->string('password_reset_code')->nullable();          // hashed, never the plain code
            $table->timestamp('password_reset_expires_at')->nullable();
            $table->unsignedTinyInteger('password_reset_attempts')->default(0);
        });

        Schema::table('products', function (Blueprint $table) {
            $table->unsignedInteger('stock')->default(0)->after('price_usd');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->string('idempotency_key', 64)->nullable()->after('order_ref');
            $table->unique(['user_id', 'idempotency_key']);
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'idempotency_key']);
            $table->dropColumn('idempotency_key');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('stock');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'seller_approved_at', 'password_reset_code',
                'password_reset_expires_at', 'password_reset_attempts',
            ]);
        });
    }
};