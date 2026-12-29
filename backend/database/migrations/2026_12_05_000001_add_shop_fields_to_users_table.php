<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * CarryOn accounts log in with a phone number, have a role (buyer / seller)
 * and can link a Telegram chat to receive order receipts.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('email')->nullable()->change(); // login is by phone, email is optional
            $table->string('phone', 20)->nullable()->unique()->after('name');
            $table->string('role', 10)->default('buyer')->after('phone'); // buyer | seller

            // Telegram
            $table->string('telegram_chat_id', 32)->nullable()->unique();
            $table->string('telegram_username')->nullable();
            $table->string('telegram_link_token', 64)->nullable()->unique();
            $table->timestamp('telegram_link_expires_at')->nullable();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('user_id')->nullable()->after('id')->constrained('users')->nullOnDelete();
            $table->timestamp('receipt_sent_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('user_id');
            $table->dropColumn('receipt_sent_at');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['phone']);
            $table->dropUnique(['telegram_chat_id']);
            $table->dropUnique(['telegram_link_token']);
            $table->dropColumn([
                'phone', 'role', 'telegram_chat_id', 'telegram_username',
                'telegram_link_token', 'telegram_link_expires_at',
            ]);
        });
    }
};
