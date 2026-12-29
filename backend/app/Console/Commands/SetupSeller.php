<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Support\Phone;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rules\Password;

/**
 * The shop has exactly ONE seller account (the owner). Nobody can register as
 * a seller on the website. Create it, or change its phone/password, with:
 *   php artisan seller:setup
 * The password is typed in hidden, so it never appears on screen or in files.
 */
class SetupSeller extends Command
{
    protected $signature = 'seller:setup';

    protected $description = 'Create or update the single seller (shop owner) account';

    public function handle(): int
    {
        $seller = User::where('role', User::ROLE_SELLER)->first();

        if ($seller) {
            $this->info("Current seller: {$seller->name} ({$seller->phone}). Leave a field empty to keep it.");
        } else {
            $this->info('No seller account yet. Let\'s create it.');
        }

        $name = $this->ask('Seller name', $seller?->name ?? 'CarryOn Owner');
        $phone = Phone::normalize($this->ask('Seller phone number', $seller?->phone));
        $password = $this->secret('New password (hidden, min 8, letters + numbers)' . ($seller ? ' - empty = keep old' : ''));
        $confirm = $password ? $this->secret('Type the password again') : null;

        $data = ['name' => $name, 'phone' => $phone];
        $rules = [
            'name' => 'required|string|max:100',
            'phone' => [
                'required',
                function ($attribute, $value, $fail) {
                    if (! Phone::isValid($value)) {
                        $fail('Please enter a valid Cambodian phone number, e.g. 012 345 678.');
                    }
                },
                // The phone must not belong to another account
                'unique:users,phone' . ($seller ? ',' . $seller->id : ''),
            ],
        ];

        if ($password || ! $seller) {
            $data['password'] = $password;
            $data['password_confirmation'] = $confirm;
            $rules['password'] = ['required', 'confirmed', Password::min(8)->letters()->numbers()];
        }

        $validator = Validator::make($data, $rules);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }
            return self::FAILURE;
        }

        $seller ??= new User();
        $seller->name = $name;
        $seller->phone = $phone;
        if ($password) {
            $seller->password = $password; // hashed by the model
        }
        $seller->role = User::ROLE_SELLER;
        $seller->seller_approved_at ??= now();
        $seller->save();

        // Make sure there is only ONE seller: any other seller becomes a buyer
        $demoted = User::where('role', User::ROLE_SELLER)->where('id', '!=', $seller->id)->get();
        foreach ($demoted as $other) {
            $other->role = User::ROLE_BUYER;
            $other->seller_approved_at = null;
            $other->save();
            $other->tokens()->delete();
        }

        if ($password) {
            // Log the seller out everywhere, so an old password/token can't be used
            $seller->tokens()->delete();
        }

        $this->info("Done. The seller can now log in on the website with {$seller->phone}.");
        if ($demoted->isNotEmpty()) {
            $this->warn("{$demoted->count()} other seller account(s) were changed to buyers.");
        }

        return self::SUCCESS;
    }
}