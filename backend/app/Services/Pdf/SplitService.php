<?php

namespace App\Services\Pdf;

use App\Exceptions\UserFacingException;
use InvalidArgumentException;
use setasign\Fpdi\Fpdi;
use ZipArchive;

class SplitService
{
    /**
     * Split the input PDF into several PDFs, bundled into one zip archive.
     *
     * Without $ranges every page becomes its own single-page PDF. With a
     * custom range such as "1-3,5,7-9", each comma-separated part becomes its
     * own PDF ("pages-1-3.pdf", "page-5.pdf", "pages-7-9.pdf").
     */
    public function splitToZip(string $inputPath, string $tempDir, string $outputZipPath, ?string $ranges = null): void
    {
        $reader = new Fpdi();
        $pageCount = $reader->setSourceFile($inputPath);

        $groups = $this->groups($ranges, $pageCount);

        $zip = new ZipArchive();
        $zip->open($outputZipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);

        foreach ($groups as $index => $pages) {
            $pdf = new Fpdi();
            $pdf->SetAutoPageBreak(false);
            $pdf->setSourceFile($inputPath);

            foreach ($pages as $pageNo) {
                $templateId = $pdf->importPage($pageNo);
                $size = $pdf->getTemplateSize($templateId);

                $orientation = $size['width'] > $size['height'] ? 'L' : 'P';
                $pdf->AddPage($orientation, [$size['width'], $size['height']]);
                $pdf->useTemplate($templateId);
            }

            $first = $pages[0];
            $last = $pages[count($pages) - 1];
            $name = count($pages) === 1 ? "page-{$first}.pdf" : "pages-{$first}-{$last}.pdf";
            $name = $this->uniqueName($name, $index);

            $pagePath = "{$tempDir}/{$index}-{$name}";
            $pdf->Output('F', $pagePath);

            $zip->addFile($pagePath, $name);
        }

        $zip->close();
    }

    /**
     * @return array<int, int[]> list of page-number groups, one per output PDF
     */
    private function groups(?string $ranges, int $pageCount): array
    {
        $ranges = trim((string) $ranges);

        if ($ranges === '') {
            return array_map(fn ($p) => [$p], range(1, $pageCount));
        }

        $groups = [];
        foreach (explode(',', $ranges) as $part) {
            if (trim($part) === '') {
                continue;
            }

            try {
                $pages = PageRange::parse($part, $pageCount);
            } catch (InvalidArgumentException) {
                throw new UserFacingException("\"{$part}\" is not a valid page range for this document, which has {$pageCount} pages.");
            }

            $groups[] = $pages;
        }

        if (empty($groups)) {
            throw new UserFacingException('Enter at least one page or range, for example 1-3,5,7-9.');
        }

        return $groups;
    }

    private array $usedNames = [];

    private function uniqueName(string $name, int $index): string
    {
        if (isset($this->usedNames[$name])) {
            $name = preg_replace('/\.pdf$/', '', $name)."-{$index}.pdf";
        }
        $this->usedNames[$name] = true;

        return $name;
    }
}
