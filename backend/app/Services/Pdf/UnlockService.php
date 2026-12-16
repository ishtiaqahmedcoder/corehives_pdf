<?php

namespace App\Services\Pdf;

use Illuminate\Support\Facades\Process;
use RuntimeException;

class UnlockService
{
    public function unlock(string $inputPath, string $password, string $outputPath): void
    {
        $result = Process::run([
            config('pdftools.qpdf'),
            "--password={$password}",
            '--decrypt',
            $inputPath,
            $outputPath,
        ]);

        // qpdf exits 3 when it succeeded but found minor structural warnings
        // (very common with bank statements and scanned documents); the output
        // is still a valid, decrypted file.
        $ok = $result->successful() || ($result->exitCode() === 3 && file_exists($outputPath));

        if (! $ok) {
            $error = strtolower($result->errorOutput());

            throw str_contains($error, 'invalid password')
                ? new \App\Exceptions\UserFacingException('That password is incorrect. Please check it and try again.')
                : new RuntimeException('Could not unlock this PDF: '.trim($result->errorOutput()));
        }
    }
}
