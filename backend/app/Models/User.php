<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public const ROLE_BUYER = 'buyer';
    public const ROLE_SELLER = 'seller';
    public const ROLES = [self::ROLE_BUYER, self::ROLE_SELLER];

    protected $fillable = [
        'name',
        'phone',
        'email',
        'password',
        // 'role' is NOT fillable on purpose: nobody can make themselves a seller
        // by sending role=seller. Only seller:setup / the seeder set it.
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'telegram_chat_id',
        'telegram_link_token',
        'telegram_link_expires_at',
        'password_reset_code',
        'password_reset_expires_at',
        'password_reset_attempts',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'telegram_link_expires_at' => 'datetime',
            'seller_approved_at' => 'datetime',
            'password_reset_expires_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }

    /**
     * A seller account only gets seller powers after an admin approves it
     * (php artisan seller:approve 0XXXXXXXX). Until then it shops like a buyer.
     */
    public function isSeller(): bool
    {
        return $this->role === self::ROLE_SELLER && $this->seller_approved_at !== null;
    }

    /** "approved", "pending", or null for buyers. */
    public function sellerStatus(): ?string
    {
        if ($this->role !== self::ROLE_SELLER) {
            return null;
        }

        return $this->seller_approved_at ? 'approved' : 'pending';
    }

    public function hasTelegram(): bool
    {
        return ! empty($this->telegram_chat_id);
    }

    /** Safe public shape of the user for the frontend. */
    public function toApi(): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'role' => $this->role,
            'seller_status' => $this->sellerStatus(),
            'telegram_connected' => $this->hasTelegram(),
            'telegram_username' => $this->telegram_username,
            'created_at' => $this->created_at,
        ];
    }
}