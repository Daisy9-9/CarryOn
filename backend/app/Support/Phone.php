<?php

namespace App\Support;

class Phone
{
    /**
     * Normalize a Cambodian phone number so the same person always gets the same login.
     * "012 345 678", "012-345-678", "+855 12 345 678" and "85512345678" all become "012345678".
     */
    public static function normalize(?string $phone): string
    {
        $digits = preg_replace('/\D+/', '', (string) $phone);

        if (str_starts_with($digits, '855')) {
            $digits = '0' . substr($digits, 3);
        }

        return $digits;
    }

    /** Cambodian numbers are 0 + 8 or 9 digits after normalizing. */
    public static function isValid(string $normalized): bool
    {
        return (bool) preg_match('/^0\d{8,9}$/', $normalized);
    }
}
