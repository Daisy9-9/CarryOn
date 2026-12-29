<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'order_ref',
        'idempotency_key',
        'full_name',
        'phone',
        'city',
        'address',
        'payment_method',
        'payment_receipt_path',
        'payment_receipt_name',
        'subtotal_usd',
        'shipping_fee_usd',
        'total_usd',
        'currency',
        'status',
        'receipt_sent_at',
    ];

    /** Internal: never sent to the browser. */
    protected $hidden = ['idempotency_key', 'payment_receipt_path'];

    protected $casts = [
        'subtotal_usd' => 'decimal:2',
        'shipping_fee_usd' => 'decimal:2',
        'total_usd' => 'decimal:2',
        'receipt_sent_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function items()
    {
        return $this->hasMany(OrderItem::class);
    }
}