<?php

namespace App\Services\Pdf;

use setasign\Fpdi\Fpdi;

class SignService
{
    /**
     * Overlay a signature image onto one page.
     *
     * @param  int  $pageNumber  1-based page number, or 0 for the last page.
     * @param  float|null  $xFraction  Left edge of the signature as a 0-1 fraction of page width (null = bottom-right).
     * @param  float|null  $yFraction  Top edge as a 0-1 fraction of page height (null = bottom-right).
     * @param  float|null  $widthFraction  Signature width as a 0-1 fraction of page width (null = 45mm).
     */
    public function sign(
        string $inputPath,
        string $signaturePath,
        int $pageNumber,
        string $outputPath,
        ?float $xFraction = null,
        ?float $yFraction = null,
        ?float $widthFraction = null,
    ): void
    {
        $pdf = new Fpdi();
        $pdf->SetAutoPageBreak(false);
        $pageCount = $pdf->setSourceFile($inputPath);

        $targetPage = $pageNumber > 0 && $pageNumber <= $pageCount ? $pageNumber : $pageCount;

        [$imgWidthPx, $imgHeightPx] = getimagesize($signaturePath);
        $aspect = $imgHeightPx / $imgWidthPx;

        for ($pageNo = 1; $pageNo <= $pageCount; $pageNo++) {
            $templateId = $pdf->importPage($pageNo);
            $size = $pdf->getTemplateSize($templateId);

            $orientation = $size['width'] > $size['height'] ? 'L' : 'P';
            $pdf->AddPage($orientation, [$size['width'], $size['height']]);
            $pdf->useTemplate($templateId);

            if ($pageNo === $targetPage) {
                $signatureWidthMm = $widthFraction !== null ? $size['width'] * $widthFraction : 45;
                $signatureWidthMm = min($signatureWidthMm, $size['width']);
                $signatureHeightMm = $signatureWidthMm * $aspect;

                if ($xFraction !== null && $yFraction !== null) {
                    $x = $size['width'] * $xFraction;
                    $y = $size['height'] * $yFraction;
                } else {
                    $margin = 12;
                    $x = $size['width'] - $signatureWidthMm - $margin;
                    $y = $size['height'] - $signatureHeightMm - $margin;
                }

                // Keep the whole signature on the page.
                $x = max(0, min($x, $size['width'] - $signatureWidthMm));
                $y = max(0, min($y, $size['height'] - $signatureHeightMm));

                $pdf->Image($signaturePath, $x, $y, $signatureWidthMm, $signatureHeightMm);
            }
        }

        $pdf->Output('F', $outputPath);
    }
}
