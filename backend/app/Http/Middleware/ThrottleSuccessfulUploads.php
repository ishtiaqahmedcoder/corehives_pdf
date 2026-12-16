<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Cache\RateLimiter;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * IP rate limit that only counts uploads that were actually accepted.
 * Rejected files (validation errors, wrong type) don't use up the hourly
 * allowance, and the 429 response says how long to wait.
 */
class ThrottleSuccessfulUploads
{
    public function __construct(private RateLimiter $limiter) {}

    public function handle(Request $request, Closure $next, int $maxAttempts = 20, int $decayMinutes = 60): Response
    {
        $key = 'uploads:'.sha1($request->ip());

        if ($this->limiter->tooManyAttempts($key, $maxAttempts)) {
            $retryAfter = $this->limiter->availableIn($key);
            $minutes = (int) ceil($retryAfter / 60);

            return response()->json([
                'error' => 'rate_limited',
                'message' => "You've reached the limit of {$maxAttempts} uploads per hour. Please try again in {$minutes} ".($minutes === 1 ? 'minute' : 'minutes').'.',
                'limit' => $maxAttempts,
                'retry_after' => $retryAfter,
            ], 429, ['Retry-After' => $retryAfter]);
        }

        $response = $next($request);

        if ($response->getStatusCode() < 400) {
            $this->limiter->hit($key, $decayMinutes * 60);
        }

        return $response;
    }
}
