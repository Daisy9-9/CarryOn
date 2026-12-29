<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\TelegramService;
use App\Support\Phone;
use Illuminate\Console\Command;

/**
 * New seller accounts start as "pending". Only an admin (someone who can run
 * commands on the server) can approve them:
 *   php artisan seller:approve 012345678
 *   php artisan seller:approve 012345678 --revoke
 *   php artisan seller:approve --list
 */
class ApproveSeller extends Command
{
    protected $signature = 'seller:approve {phone? : The seller\'s phone number}
                            {--revoke : Take seller approval away again}
                            {--list : Show sellers waiting for approval}';

    protected $description = 'Approve (or revoke) a seller account';

    public function handle(TelegramService $telegram): int
    {
        if ($this->option('list')) {
            $pending = User::where('role', User::ROLE_SELLER)->whereNull('seller_approved_at')->get();
            if ($pending->isEmpty()) {
                $this->info('No sellers are waiting for approval.');
            } else {
                $this->table(['Phone', 'Name', 'Signed up'], $pending->map(fn ($u) => [
                    $u->phone, $u->name, $u->created_at->format('Y-m-d H:i'),
                ]));
            }

            return self::SUCCESS;
        }

        $phone = Phone::normalize($this->argument('phone'));
        $user = User::where('phone', $phone)->first();

        if (! $user || $user->role !== User::ROLE_SELLER) {
            $this->error("No seller account with phone {$phone}.");

            return self::FAILURE;
        }

        $revoke = (bool) $this->option('revoke');
        $user->forceFill(['seller_approved_at' => $revoke ? null : now()])->save();

        if ($user->telegram_chat_id) {
            $telegram->sendMessage(
                $user->telegram_chat_id,
                $revoke
                    ? 'ℹ️ Your CarryOn seller approval was removed. Please contact the shop for details.'
                    : '🎉 Your CarryOn seller account has been approved!'
            );
        }

        $this->info($revoke ? "Seller approval removed for {$user->name} ({$phone})." : "Approved {$user->name} ({$phone}) as a seller.");

        return self::SUCCESS;
    }
}