<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('name_en')->nullable();
            $table->string('name_km')->nullable();
            $table->string('slug')->unique();
            $table->string('image')->nullable();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('name');
            $table->string('name_en')->nullable();
            $table->string('name_km')->nullable();
            $table->decimal('price_usd', 8, 2)->default(0.00);
            $table->decimal('original_price_usd', 8, 2)->nullable();
            $table->string('image');
            $table->string('badge')->nullable();
            $table->decimal('rating', 3, 2)->default(5.00);
            $table->integer('reviews_count')->default(0);
            $table->json('sizes')->nullable();
            $table->json('colors')->nullable();
            $table->json('colors_km')->nullable(); // same order as colors
            $table->text('description')->nullable();
            $table->text('description_km')->nullable();
            $table->boolean('is_featured')->default(false);
            $table->timestamps();
        });

        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_ref')->unique();
            $table->string('full_name');
            $table->string('phone');
            $table->string('city');
            $table->string('address');
            $table->enum('payment_method', ['cod', 'card'])->default('cod');
            $table->decimal('subtotal_usd', 10, 2);
            $table->decimal('shipping_fee_usd', 8, 2)->default(0.00);
            $table->decimal('total_usd', 10, 2);
            $table->string('currency')->default('USD');
            $table->string('status')->default('pending');
            $table->timestamps();
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            // Kept nullable (no cascade) so old orders survive if a product is deleted
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name');
            $table->integer('quantity')->default(1);
            $table->string('selected_size')->nullable();
            $table->string('selected_color')->nullable();
            $table->decimal('unit_price_usd', 8, 2);
            $table->decimal('total_price_usd', 10, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
        Schema::dropIfExists('products');
        Schema::dropIfExists('categories');
    }
};
