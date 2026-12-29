<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * KHQR (ABA / Bakong) payments: the buyer pays by scanning a QR code and uploads a
 * screenshot of the transfer, which the seller checks by hand.
 *
 * Safe to run on a database that already has some of these columns: each column
 * is only added when it is missing (Schema::hasColumn guards).
 */
return new class extends Migration
{
    public function up(): void
    {
        // Was enum('cod', 'card'): a plain string so 'khqr' is accepted by the database
        Schema::table('orders', function (Blueprint $table) {
            $table->string('payment_method', 20)->default('cod')->change();
        });

        // Screenshot of the KHQR transfer, kept on the private disk (never public)
        if (! Schema::hasColumn('orders', 'payment_receipt_path')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('payment_receipt_path')->nullable()->after('payment_method');
            });
        }

        if (! Schema::hasColumn('orders', 'payment_receipt_name')) {
            Schema::table('orders', function (Blueprint $table) {
                $table->string('payment_receipt_name')->nullable()->after('payment_receipt_path');
            });
        }
    }

    public function down(): void
    {
        $columns = array_values(array_filter(
            ['payment_receipt_path', 'payment_receipt_name'],
            fn ($column) => Schema::hasColumn('orders', $column),
        ));

        if ($columns) {
            Schema::table('orders', function (Blueprint $table) use ($columns) {
                $table->dropColumn($columns);
            });
        }
    }
};
