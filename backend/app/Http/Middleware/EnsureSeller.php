<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Lets the request through only for the shop's (approved) seller account.
 * Buyers get "403 Forbidden", even if they call the API with their own tools.
 */
class EnsureSeller
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()?->isSeller()) {
            return response()->json([
                'success' => false,
                'message' => 'Only the shop seller can do this.',
            ], 403);
        }

        return $next($request);
    }
}