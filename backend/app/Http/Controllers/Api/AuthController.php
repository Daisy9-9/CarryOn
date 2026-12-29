<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\TelegramService;
use App\Support\Phone;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /** Wrong passwords allowed per phone number before it is locked for a while. */
    private const MAX_LOGIN_ATTEMPTS = 5;

    private const LOCK_SECONDS = 60;

    /** "Forgot password" codes: how long they last and how many tries are allowed. */
    private const RESET_CODE_MINUTES = 10;

    private const RESET_CODE_MAX_TRIES = 5;

    /**
     * Create a BUYER account (phone + password) and return a login token.
     * Nobody can register as a seller: the shop has one seller account,
     * made by the owner with: php artisan seller:setup
     */
    public function register(Request $request)
    {
        $request->merge(['phone' => Phone::normalize($request->input('phone'))]);

        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'phone' => [
                'required',
                'string',
                function ($attribute, $value, $fail) {
                    if (! Phone::isValid($value)) {
                        $fail('Please enter a valid Cambodian phone number, e.g. 012 345 678.');
                    }
                },
                'unique:users,phone',
            ],
            'role' => ['sometimes', Rule::in(User::ROLES)],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ], [
            'phone.unique' => 'This phone number already has an account. Please log in.',
        ]);

        // Any "role" sent by the browser is ignored: new accounts are always buyers
        $user = new User($validated);
        $user->role = User::ROLE_BUYER;
        $user->save();

        return response()->json([
            'success' => true,
            'data' => [
                'token' => $user->createToken('web')->plainTextToken,
                'user' => $user->toApi(),
            ],
        ], 201);
    }

    /**
     * Log in with phone + password and return a new token.
     */
    public function login(Request $request)
    {
        $request->merge(['phone' => Phone::normalize($request->input('phone'))]);

        $validated = $request->validate([
            'phone' => 'required|string',
            'password' => 'required|string',
        ]);

        // Limit wrong passwords PER PHONE NUMBER (the route also limits per IP address),
        // so nobody can keep guessing one person's password by switching networks.
        $key = 'login:' . $validated['phone'];
        if (RateLimiter::tooManyAttempts($key, self::MAX_LOGIN_ATTEMPTS)) {
            $seconds = RateLimiter::availableIn($key);
            throw ValidationException::withMessages([
                'phone' => "Too many wrong passwords. Please try again in {$seconds} seconds.",
            ])->status(429);
        }

        $user = User::where('phone', $validated['phone'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($key, self::LOCK_SECONDS);
            throw ValidationException::withMessages([
                'phone' => 'Phone number or password is incorrect.',
            ]);
        }

        RateLimiter::clear($key);

        return response()->json([
            'success' => true,
            'data' => [
                'token' => $user->createToken('web')->plainTextToken,
                'user' => $user->toApi(),
            ],
        ]);
    }

    /**
     * Forgot password, step 1: send a 6-digit code to the user's connected Telegram.
     * The answer is the same whether or not the phone has an account (or Telegram),
     * so this cannot be used to find out who is registered.
     */
    public function forgotPassword(Request $request, TelegramService $telegram)
    {
        $request->merge(['phone' => Phone::normalize($request->input('phone'))]);
        $validated = $request->validate(['phone' => 'required|string']);

        $user = User::where('phone', $validated['phone'])->first();

        // At most one code per minute per account, so nobody can flood someone's Telegram
        $sentRecently = $user?->password_reset_expires_at
            && $user->password_reset_expires_at->gt(now()->addMinutes(self::RESET_CODE_MINUTES - 1));

        if ($user?->hasTelegram() && $telegram->isConfigured() && ! $sentRecently) {
            $code = (string) random_int(100000, 999999);

            $user->forceFill([
                'password_reset_code' => Hash::make($code),
                'password_reset_expires_at' => now()->addMinutes(self::RESET_CODE_MINUTES),
                'password_reset_attempts' => 0,
            ])->save();

            $telegram->sendMessage(
                $user->telegram_chat_id,
                "🔐 Your CarryOn password reset code is <b>{$code}</b>\n\n"
                . 'It expires in ' . self::RESET_CODE_MINUTES . ' minutes. '
                . "If you did not ask for this, ignore this message — your password has not changed."
            );
        }

        return response()->json([
            'success' => true,
            'message' => 'If this phone number has an account with Telegram connected, a code has been sent to that Telegram chat.',
        ]);
    }

    /**
     * Forgot password, step 2: check the code and set a new password.
     * All devices are logged out afterwards.
     */
    public function resetPassword(Request $request)
    {
        $request->merge(['phone' => Phone::normalize($request->input('phone'))]);
        $validated = $request->validate([
            'phone' => 'required|string',
            'code' => 'required|digits:6',
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ]);

        $user = User::where('phone', $validated['phone'])->first();
        $invalid = fn () => ValidationException::withMessages(['code' => 'The code is wrong or has expired.']);

        if (! $user || ! $user->password_reset_code || $user->password_reset_expires_at?->isPast()) {
            throw $invalid();
        }

        if (! Hash::check($validated['code'], $user->password_reset_code)) {
            $user->increment('password_reset_attempts');
            if ($user->password_reset_attempts >= self::RESET_CODE_MAX_TRIES) {
                // Too many wrong codes: throw this code away, the user must ask for a new one
                $user->forceFill(['password_reset_code' => null, 'password_reset_expires_at' => null])->save();
            }
            throw $invalid();
        }

        $user->forceFill([
            'password' => $validated['password'],
            'password_reset_code' => null,
            'password_reset_expires_at' => null,
            'password_reset_attempts' => 0,
        ])->save();

        $user->tokens()->delete(); // log out every device that used the old password
        RateLimiter::clear('login:' . $user->phone);

        return response()->json([
            'success' => true,
            'message' => 'Password changed. Please log in with your new password.',
        ]);
    }

    /** The logged-in user (also used by the frontend to check Telegram status). */
    public function me(Request $request)
    {
        return response()->json([
            'success' => true,
            'data' => $request->user()->toApi(),
        ]);
    }

    /** Log out: delete the token used for this request. */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['success' => true]);
    }
}