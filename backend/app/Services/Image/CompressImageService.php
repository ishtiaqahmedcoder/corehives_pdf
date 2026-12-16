<?php

namespace App\Services\Image;

class CompressImageService
{
    public function compress(string $inputPath, string $outputPath, int $quality = 72): void
    {
        $format = GdImage::formatOf($inputPath);
        $image = GdImage::load($inputPath);

        GdImage::save($image, $outputPath, $format, $quality);

        imagedestroy($image);

        // Re-encoding an already-optimised image can make it larger. Never hand
        // the user a bigger file than they uploaded: fall back to the original.
        clearstatcache();
        if (filesize($outputPath) >= filesize($inputPath)) {
            copy($inputPath, $outputPath);
        }
    }
}
