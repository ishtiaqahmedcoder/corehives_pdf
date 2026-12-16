<?php

namespace App\Services\Image;

use App\Exceptions\UserFacingException;
use Illuminate\Support\Facades\Process;

class HtmlToImageService
{
    public function render(string $url, string $outputPath, string $format = 'jpg'): void
    {
        $url = self::normalizeUrl($url);
        self::assertSafeUrl($url);

        if (config('pdftools.browser') && $this->renderWithBrowser($url, $outputPath, $format)) {
            return;
        }

        $result = Process::timeout(60)->run([
            config('pdftools.wkhtmltoimage'),
            '--format', $format,
            '--width', '1280',
            '--quality', '90',
            '--javascript-delay', '1500',
            '--load-error-handling', 'ignore',
            '--load-media-error-handling', 'ignore',
            $url,
            $outputPath,
        ]);

        if (! file_exists($outputPath) || filesize($outputPath) === 0) {
            $error = strtolower($result->errorOutput());

            if (str_contains($error, 'host not found') || str_contains($error, 'hostnotfound')) {
                throw new UserFacingException('We could not find that website. Check the address for typos.');
            }
            if (str_contains($error, 'timeout') || str_contains($error, 'timed out')) {
                throw new UserFacingException('The website took too long to respond, so we could not capture it.');
            }
            if (str_contains($error, 'connection refused') || str_contains($error, 'connectionrefused')) {
                throw new UserFacingException('The website refused the connection. Make sure it is online and public.');
            }

            throw new UserFacingException('We could not capture this page. Make sure the URL is public and loads in a normal browser, then try again.');
        }
    }

    /** Capture with headless Chrome/Edge. Returns false to fall back to wkhtmltoimage. */
    private function renderWithBrowser(string $url, string $outputPath, string $format): bool
    {
        $result = Process::timeout(70)->run([
            config('pdftools.node'),
            base_path('bin/render/screenshot.mjs'),
            config('pdftools.browser'),
            $url,
            $outputPath,
            $format,
        ]);

        if ($result->successful() && file_exists($outputPath) && filesize($outputPath) > 0) {
            return true;
        }

        $error = strtolower($result->errorOutput().$result->output());
        @unlink($outputPath);

        if (str_contains($error, 'err_name_not_resolved')) {
            throw new UserFacingException('We could not find that website. Check the address for typos.');
        }
        if (str_contains($error, 'err_connection_refused')) {
            throw new UserFacingException('The website refused the connection. Make sure it is online and public.');
        }
        if (str_contains($error, 'err_cert') || str_contains($error, 'err_ssl')) {
            throw new UserFacingException('The website has a security certificate problem, so it cannot be captured safely.');
        }
        if (str_contains($error, 'timeout') || str_contains($error, 'err_timed_out')) {
            throw new UserFacingException('The website took too long to respond, so we could not capture it.');
        }

        return false;
    }

    /** Add https:// when the user typed a bare domain such as "example.com". */
    public static function normalizeUrl(string $url): string
    {
        $url = trim($url);

        return preg_match('#^[a-z][a-z0-9+.\-]*://#i', $url) ? $url : 'https://'.$url;
    }

    /**
     * Reject anything but a plain http(s) URL pointing at a public host, so this
     * tool cannot be used to make the server fetch internal/private addresses
     * (SSRF) — e.g. cloud metadata endpoints, localhost, or private LAN IPs.
     * Messages are user-facing and say exactly what is wrong.
     */
    public static function assertSafeUrl(string $url): void
    {
        $parts = parse_url($url);

        if (! $parts || empty($parts['host'])) {
            throw new UserFacingException('That does not look like a valid web address. Enter a full URL such as https://example.com.');
        }

        if (! in_array(strtolower($parts['scheme'] ?? ''), ['http', 'https'], true)) {
            throw new UserFacingException('Only http:// and https:// addresses are supported.');
        }

        $host = $parts['host'];
        $isIp = (bool) filter_var($host, FILTER_VALIDATE_IP);
        $ip = $isIp ? $host : gethostbyname($host);

        $privateMessage = 'Local and private addresses (such as localhost, 127.0.0.1 or 192.168.x.x) cannot be captured because our servers cannot reach your computer. Enter a public website URL instead.';

        if (strtolower($host) === 'localhost' || str_ends_with(strtolower($host), '.localhost') || str_ends_with(strtolower($host), '.local')) {
            throw new UserFacingException($privateMessage);
        }

        if (! $isIp && $ip === $host) {
            throw new UserFacingException('We could not find that website. Check the address for typos.');
        }

        if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
            throw new UserFacingException($privateMessage);
        }
    }
}
