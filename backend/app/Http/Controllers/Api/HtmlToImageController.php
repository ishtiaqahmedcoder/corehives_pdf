<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Api\Concerns\ChargesApiKey;
use App\Http\Controllers\Controller;
use App\Jobs\HtmlToImageJob;
use App\Exceptions\UserFacingException;
use App\Models\PdfJob;
use App\Services\Image\HtmlToImageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class HtmlToImageController extends Controller
{
    use ChargesApiKey;

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'url' => ['required', 'string', 'max:2048'],
            'format' => ['nullable', 'in:jpg,png'],
        ]);

        $url = HtmlToImageService::normalizeUrl($request->input('url'));

        // Fail fast with a specific reason instead of queuing a doomed job.
        try {
            HtmlToImageService::assertSafeUrl($url);
        } catch (UserFacingException $e) {
            throw ValidationException::withMessages(['url' => [$e->getMessage()]]);
        }

        if ($quotaError = $this->chargeApiKey($request, 1)) {
            return $quotaError;
        }

        $apiKey = $request->attributes->get('apiKey');

        $job = PdfJob::create([
            'tool_type' => 'html-to-image',
            'status' => 'pending',
            'options' => [
                'url' => $url,
                'format' => $request->input('format', 'jpg'),
            ],
            'ip_hash' => hash('sha256', $request->ip().config('app.key')),
            'api_key_id' => $apiKey?->id,
            'expires_at' => now()->addHour(),
        ]);

        HtmlToImageJob::dispatch($job->id)->onQueue('light');

        return response()->json(['job_id' => $job->id], 202);
    }
}
