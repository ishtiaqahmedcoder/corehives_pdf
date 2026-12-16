<?php

namespace App\Services\Pdf;

use Illuminate\Support\Facades\Process;
use RuntimeException;

class CompressService
{
    /**
     * Compress with Ghostscript, trying progressively stronger presets, and
     * keep the smallest result. If nothing beats the original (already
     * optimised PDFs often grow when re-encoded), the original is returned
     * unchanged so the user never downloads a larger file.
     *
     * @return array{original: int, final: int, reduced: bool}
     */
    public function compress(string $inputPath, string $outputPath): array
    {
        $original = filesize($inputPath);
        $best = null;
        $bestSize = $original;

        foreach (['/ebook', '/screen'] as $preset) {
            $candidate = $outputPath.'.'.ltrim($preset, '/').'.tmp';

            $result = Process::run([
                config('pdftools.ghostscript'),
                '-sDEVICE=pdfwrite',
                '-dCompatibilityLevel=1.4',
                "-dPDFSETTINGS={$preset}",
                '-dNOPAUSE',
                '-dQUIET',
                '-dBATCH',
                "-sOutputFile={$candidate}",
                $inputPath,
            ]);

            if (! $result->successful() || ! file_exists($candidate)) {
                @unlink($candidate);
                if ($best === null && $preset === '/screen') {
                    throw new RuntimeException('Ghostscript compression failed: '.$result->errorOutput());
                }
                continue;
            }

            $size = filesize($candidate);
            if ($size < $bestSize) {
                if ($best !== null) {
                    @unlink($best);
                }
                $best = $candidate;
                $bestSize = $size;
            } else {
                @unlink($candidate);
            }

            // Good enough (>= 10% smaller): no need for the lossier preset.
            if ($best !== null && $bestSize <= $original * 0.9) {
                break;
            }
        }

        if ($best !== null) {
            rename($best, $outputPath);
        } else {
            copy($inputPath, $outputPath);
        }

        return ['original' => $original, 'final' => filesize($outputPath), 'reduced' => $best !== null];
    }
}
