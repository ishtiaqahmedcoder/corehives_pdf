<?php

return [
    'qpdf' => env('QPDF_BINARY', 'qpdf'),
    'ghostscript' => env('GHOSTSCRIPT_BINARY', 'gswin64c'),
    'tesseract' => env('TESSERACT_BINARY', 'tesseract'),
    'libreoffice' => env('LIBREOFFICE_BINARY', 'soffice'),
    // Headless Chrome/Edge gives accurate full-page captures (modern CSS, webp/avif,
    // lazy-loaded images). Auto-detected; wkhtmltoimage is the fallback.
    'browser' => env('RENDER_BROWSER_BINARY') ?: (function () {
        foreach ([
            'C:/Program Files/Google/Chrome/Application/chrome.exe',
            'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
            'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
            'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
            '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
        ] as $path) {
            if (file_exists($path)) {
                return $path;
            }
        }

        return null;
    })(),
    'node' => env('NODE_BINARY', 'node'),
    'wkhtmltoimage' => env('WKHTMLTOIMAGE_BINARY', 'wkhtmltoimage'),
    'python' => env('PYTHON_BINARY', 'python'),
    'realesrgan' => env('REALESRGAN_BINARY', 'realesrgan-ncnn-vulkan'),
    'realesrgan_models' => env('REALESRGAN_MODELS_PATH', base_path('bin/realesrgan/models')),
];
