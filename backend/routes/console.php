<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

/*
|--------------------------------------------------------------------------
| CarryOn scheduled jobs
|--------------------------------------------------------------------------
| Run the scheduler with:  php artisan schedule:work   (keep it open)
| On a real server, use one cron line instead (see Laravel docs: "Running the Scheduler").
*/

// Delete login tokens that expired more than 24 hours ago (they already stopped working)
Schedule::command('sanctum:prune-expired --hours=24')->daily();