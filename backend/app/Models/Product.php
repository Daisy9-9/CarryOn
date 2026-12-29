<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/**
 * @property int $id
 * @property int|null $category_id
 * @property string $name
 * @property string|null $name_en
 * @property string|null $name_km
 * @property float $price_usd
 * @property int $stock
 * @property float|null $original_price_usd
 * @property string|null $image
 * @property array|null $image_crop
 * @property string|null $badge
 * @property float|null $rating
 * @property int|null $reviews_count
 * @property array|null $sizes
 * @property array|null $colors
 * @property array|null $colors_km
 * @property string|null $description
 * @property string|null $description_km
 * @property bool $is_featured
 * @property bool $is_active
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @property-read Category|null $category
 */
class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'category_id',
        'name',
        'name_en',
        'name_km',
        'price_usd',
        'stock',
        'original_price_usd',
        'image',
        'image_crop',
        'badge',
        'rating',
        'reviews_count',
        'sizes',
        'colors',
        'colors_km',
        'description',
        'description_km',
        'is_featured',
        'is_active',
    ];

    protected $casts = [
        'price_usd' => 'float',
        'stock' => 'integer',
        'original_price_usd' => 'float',
        'rating' => 'float',
        'reviews_count' => 'integer',
        'sizes' => 'array',
        'colors' => 'array',
        'colors_km' => 'array',
        'image_crop' => 'array',
        'is_featured' => 'boolean',
        'is_active' => 'boolean',
    ];

    /**
     * Products the seller has hidden are left out of every query by default,
     * so the shop, categories and checkout never show them.
     * The seller dashboard uses Product::withHidden() to see them too.
     */
    protected static function booted(): void
    {
        static::addGlobalScope('active', fn (Builder $query) => $query->where('products.is_active', true));
    }

    public function scopeWithHidden(Builder $query): Builder
    {
        return $query->withoutGlobalScope('active');
    }

    public function category()
    {
        return $this->belongsTo(Category::class);
    }

    public function orderItems()
    {
        return $this->hasMany(OrderItem::class);
    }
}