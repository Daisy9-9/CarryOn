<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Seller dashboard: how each product photo sits in the shop's product card
 * { "fit": "cover"|"contain", "positionX": 0-100, "positionY": 0-100, "zoom": 1-1.5 }.
 * Null means the card's defaults (fill the frame, centred, no zoom).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->json('image_crop')->nullable()->after('image');
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->dropColumn('image_crop');
        });
    }
};
