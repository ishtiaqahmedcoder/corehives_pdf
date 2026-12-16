<?php

namespace App\Http\Controllers\Api\Concerns;

use App\Models\ApiKey;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

trait ChargesApiKey
{
    /**
     * Bill the request against the caller's API-key quota, one unit per input
     * file. Call this only AFTER validation has passed, so rejected uploads
     * never cost quota. Returns a 429 response when the quota would be
     * exceeded (nothing is charged in that case), or null when it is fine
     * to proceed (also null for anonymous, non-API-key web traffic).
     */
    protected function chargeApiKey(Request $request, int $files = 1): ?JsonResponse
    {
        /** @var ApiKey|null $apiKey */
        $apiKey = $request->attributes->get('apiKey');

        if (! $apiKey || $apiKey->tryCharge(max(1, $files))) {
            return null;
        }

        $apiKey->refresh();

        return response()->json([
            'error' => 'quota_exceeded',
            'message' => "This request needs {$files} file(s) but only {$apiKey->quotaRemaining()} remain in your {$apiKey->plan} plan for this period.",
            'quota' => $apiKey->monthly_quota,
            'used' => $apiKey->files_used_this_period,
            'resets_at' => $apiKey->period_reset_at,
        ], 429);
    }
}
