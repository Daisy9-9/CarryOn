<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\NewsletterSubscriber;
use Illuminate\Http\Request;

class NewsletterController extends Controller
{
    /**
     * Save a newsletter subscriber. Subscribing twice with the same email is not an error.
     */
    public function subscribe(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email:rfc|max:255',
        ]);

        NewsletterSubscriber::firstOrCreate([
            'email' => strtolower(trim($validated['email'])),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Subscribed successfully',
        ]);
    }
}
