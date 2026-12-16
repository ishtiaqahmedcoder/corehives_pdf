<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Routing\Exceptions\InvalidSignatureException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

/**
 * Friendly page shown when someone opens an expired / invalid download link
 * in a browser, instead of a raw JSON exception with a stack trace.
 */
$expiredDownloadPage = static function (): string {
    $home = rtrim((string) env('FRONTEND_URL', config('app.url')), '/');

    return <<<HTML
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Link expired | PDFHives</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f7f6fb;font-family:Inter,system-ui,Segoe UI,Roboto,sans-serif;color:#3f3d4a}
  .card{max-width:440px;margin:24px;padding:40px 32px;background:#fff;border:1px solid #e6e4ee;border-radius:20px;text-align:center}
  h1{margin:0 0 10px;font-size:22px;color:#16141f}
  p{margin:0 0 24px;line-height:1.6;font-size:15px}
  a{display:inline-block;padding:12px 22px;border-radius:12px;background:#7c3aed;color:#fff;text-decoration:none;font-weight:600;font-size:15px}
</style>
</head>
<body>
  <div class="card">
    <h1>This download link has expired</h1>
    <p>For your privacy, files are deleted one hour after processing and download links stop working shortly after. Please run the tool again to get a fresh file.</p>
    <a href="{$home}/">Back to PDFHives</a>
  </div>
</body>
</html>
HTML;
};

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->api(append: [\App\Http\Middleware\NoIndexApi::class]);

        $middleware->alias([
            'apikey' => \App\Http\Middleware\ApiKeyAuth::class,
            'upload.throttle' => \App\Http\Middleware\ThrottleSuccessfulUploads::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) use ($expiredDownloadPage): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        // Download links: an invalid/expired signature, a missing job (already
        // cleaned up) or a 410 all mean "this file is gone". Browsers get a
        // friendly page; API clients get a clean JSON error. Never a stack trace.
        $exceptions->render(function (\Throwable $e, Request $request) use ($expiredDownloadPage) {
            if (! $request->routeIs('jobs.download')) {
                return null;
            }

            $expired = $e instanceof InvalidSignatureException
                || $e instanceof ModelNotFoundException
                || ($e instanceof HttpExceptionInterface && in_array($e->getStatusCode(), [403, 404, 410], true));

            if (! $expired) {
                return null;
            }

            if ($request->acceptsHtml() && ! $request->expectsJson()) {
                return response($expiredDownloadPage(), 410)->header('Content-Type', 'text/html; charset=UTF-8');
            }

            return response()->json([
                'error' => 'link_expired',
                'message' => 'This download link has expired. Files are deleted one hour after processing, so please run the tool again.',
            ], 410);
        });
    })->create();
