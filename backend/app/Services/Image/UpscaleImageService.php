<?php

namespace App\Services\Image;

use App\Exceptions\UserFacingException;
use Illuminate\Process\Exceptions\ProcessTimedOutException;
use Illuminate\Support\Facades\Process;
use RuntimeException;

class UpscaleImageService
{
    /** Largest input (in pixels) accepted; the output is 16x this many pixels. */
    public const MAX_INPUT_PIXELS = 1_500_000;

    /**
     * Upscale 4x using the bundled realesrgan-x4plus model. That model is
     * trained specifically for a 4x ratio, so the ratio isn't configurable
     * here — only the bundled model is shipped, to keep this download small.
     *
     * @param  (callable(int): void)|null  $onProgress  receives 0-100 as the model runs
     */
    public function upscale(string $inputPath, string $outputPath, ?callable $onProgress = null): void
    {
        $size = @getimagesize($inputPath);
        if ($size && $size[0] * $size[1] > self::MAX_INPUT_PIXELS) {
            throw new UserFacingException(
                "This image is too large to upscale ({$size[0]} x {$size[1]} px). Upscaling works best on images up to about 1500 x 1000 px. Resize it first, then try again."
            );
        }

        try {
            $result = Process::timeout(110)->run([
                config('pdftools.realesrgan'),
                '-i', $inputPath,
                '-o', $outputPath,
                '-m', config('pdftools.realesrgan_models'),
                '-n', 'realesrgan-x4plus',
                '-s', '4',
            ], function (string $type, string $output) use ($onProgress) {
                if ($onProgress && preg_match_all('/(\d{1,3}(?:\.\d+)?)%/', $output, $matches)) {
                    $onProgress((int) min(100, (float) end($matches[1])));
                }
            });
        } catch (ProcessTimedOutException) {
            @unlink($outputPath);
            throw new UserFacingException('Upscaling took too long and was stopped. Try a smaller image.');
        }

        if (! $result->successful() || ! file_exists($outputPath)) {
            throw new RuntimeException('Real-ESRGAN upscaling failed: '.$result->errorOutput());
        }
    }
}
