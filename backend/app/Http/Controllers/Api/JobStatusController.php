<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PdfJob;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;

class JobStatusController extends Controller
{
    public function show(Request $request, string $id): JsonResponse
    {
        $job = PdfJob::with('files')->find($id);

        // Files are wiped an hour after processing, so a missing job (or one
        // past its expiry) is an expected "expired" state, not an error: the
        // frontend shows a friendly message instead of polling forever.
        if (! $job && $request->is('api/v1/*')) {
            abort(404, 'Job not found.');
        }

        if (! $job || ($job->expires_at && $job->expires_at->isPast())) {
            return response()->json([
                'id' => $id,
                'tool_type' => $job?->tool_type,
                'status' => 'expired',
                'progress' => 0,
                'error_message' => 'This file has expired. Files are deleted one hour after processing, so please run the tool again.',
                'download_url' => null,
                'expires_at' => $job?->expires_at,
            ]);
        }

        $downloadUrl = null;

        if ($job->status === 'completed') {
            $output = $job->outputFileRecords()->first();

            if ($output) {
                $downloadUrl = URL::temporarySignedRoute(
                    'jobs.download',
                    now()->addMinutes(30),
                    ['job' => $job->id, 'file' => $output->id]
                );
            }
        }

        return response()->json([
            'id' => $job->id,
            'tool_type' => $job->tool_type,
            'status' => $job->status,
            'progress' => $job->progress,
            'error_message' => $job->error_message,
            'download_url' => $downloadUrl,
            'expires_at' => $job->expires_at,
        ]);
    }
}
