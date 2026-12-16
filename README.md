<div align="center">

# PDFHives

**Free PDF and image tools. No signup, no watermark. Files auto-delete after one hour.**

A product by **CoreHives**. Built with Laravel and React.

[![License: MIT](https://img.shields.io/badge/License-MIT-7c3aed.svg)](LICENSE)
![PHP](https://img.shields.io/badge/PHP-8.3%2B-777bb4)
![Laravel](https://img.shields.io/badge/Laravel-13-ff2d20)
![React](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

</div>

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Tool catalogue](#tool-catalogue)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Running the app](#running-the-app)
- [Developer API](#developer-api)
- [Privacy and security](#privacy-and-security)
- [SEO, GEO and AI visibility](#seo-geo-and-ai-visibility)
- [Internationalisation](#internationalisation)
- [Project structure](#project-structure)
- [Testing and quality](#testing-and-quality)
- [Deployment notes](#deployment-notes)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [Third-party software and licences](#third-party-software-and-licences)
- [License](#license)

## Overview

PDFHives is a free, ad-supported web app with more than 35 PDF and image tools, in the spirit of iLovePDF. Everything runs on open-source tooling, so there are no paid APIs and no per-file fees. Visitors never need an account. Developers can also use every tool through a documented REST API with API keys, quotas and webhooks.

## Features

- **35+ tools** for PDFs and images, all free to use.
- **No signup and no watermark.** Fair-use limits apply (20 accepted uploads per hour per visitor, 50 MB per file).
- **Privacy first.** Every uploaded and generated file is permanently deleted one hour after processing.
- **Sign PDF** with a drawn, typed or uploaded signature, dragged to any position on any page.
- **Developer API** with a dashboard, API keys, monthly quotas, webhooks, interactive docs and a live tester.
- **Six languages** including right-to-left layouts: English, Urdu, Hindi, Arabic, Spanish and French.
- **Responsive UI** with light and dark themes and a mobile navigation menu.
- **Background processing** through a database queue, with live progress, clear errors and expired-file handling.

## Tool catalogue

### PDF tools

| Category | Tools |
| --- | --- |
| Organize | Merge, Split (with custom page ranges), Remove Pages, Extract Pages, Organize, Rotate |
| Optimize | Compress, OCR |
| Convert | JPG to PDF, PDF to Word, PDF to PowerPoint, PDF to Excel, PDF to Markdown, Word to PDF, PowerPoint to PDF, Excel to PDF |
| Edit and sign | Add Watermark, Add Page Numbers, Edit PDF, Crop PDF, Sign PDF |
| Security | Protect (add password), Unlock (remove password) |
| Exclusive | Batch Processing (up to 20 files per request) |

### Image tools

Compress, Resize, Rotate, Convert to JPG, Crop, Convert from JPG, Watermark, Photo Editor, Meme Generator, Upscale (4x, Real-ESRGAN), Remove Background, Blur Faces and HTML to Image.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | PHP 8.3+, Laravel 13, Laravel Sanctum, database queue |
| Database | MySQL 8 (SQLite also works for local development) |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Framer Motion, react-i18next, pdf.js |
| PDF engines | FPDI/FPDF, smalot/pdfparser, Ghostscript, qpdf, Tesseract, LibreOffice (headless) |
| Office output | PhpWord, PhpSpreadsheet, PhpPresentation |
| Image engines | PHP GD, Real-ESRGAN (ncnn Vulkan), rembg and OpenCV (Python), headless Chrome or Edge |

## Architecture

```
Browser (React SPA)
   |  multipart upload                     poll status
   v                                         ^
Laravel API  ->  validates, stores input  ->  pdf_jobs (database)
   |                                         ^
   |  dispatch to "light" or "heavy" queue   |  progress, result
   v                                         |
Queue worker  ->  Job class  ->  Service class  ->  qpdf / Ghostscript / GD / ...
   |
   v
Signed, time-limited download URL  ->  scheduled cleanup deletes files after 1 hour
```

- Each tool is a queued **Job** that calls a focused **Service**, so adding a tool is mostly adding one of each.
- The `light` queue handles quick tasks, the `heavy` queue handles slow ones (OCR, Office conversion, AI image tools).
- Downloads use signed URLs. Expired or invalid links show a friendly page instead of an error.
- The same controllers and jobs serve both the website and the public API. Only the auth and quota layer differs.

## Getting started

### Prerequisites

| Requirement | Notes |
| --- | --- |
| PHP 8.3+ | With extensions `gd`, `zip`, `mbstring`, `xml`, `curl`, `pdo_mysql` |
| Composer 2 | |
| Node.js 20+ | Frontend build, and the headless-browser renderer script |
| MySQL 8 | Or use SQLite for a quick local run |
| Ghostscript | Compress PDF |
| qpdf | Unlock PDF |
| Tesseract | OCR (optional) |
| LibreOffice | Word, PowerPoint and Excel to PDF (optional) |
| Chrome or Edge | HTML to Image, auto-detected (wkhtmltoimage is the fallback) |
| Python 3.10+ | Remove Background and Blur Faces (optional) |

Tools whose binary is missing simply fail with a friendly message. The rest of the app keeps working.

### 1. Clone

```bash
git clone https://github.com/ishtiaqahmedcoder/corehives_pdf.git
cd corehives_pdf
```

### 2. Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Edit `.env` (see [Configuration](#configuration)), create the database, then:

```bash
php artisan migrate
```

Optional, for Remove Background and Blur Faces:

```bash
pip install -r python/requirements.txt
```

### 3. Frontend

```bash
cd frontend
npm install
```

## Configuration

Key settings in `backend/.env`:

```ini
APP_NAME=PDFHives
APP_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173

DB_CONNECTION=mysql
DB_DATABASE=corehives_pdf
DB_USERNAME=root
DB_PASSWORD=

QUEUE_CONNECTION=database

# Absolute paths to command line tools (leave empty if they are on PATH)
QPDF_BINARY=
GHOSTSCRIPT_BINARY=
TESSERACT_BINARY=
LIBREOFFICE_BINARY=
WKHTMLTOIMAGE_BINARY=
REALESRGAN_BINARY=
PYTHON_BINARY=
RENDER_BROWSER_BINARY=   # Chrome or Edge; auto-detected when empty
NODE_BINARY=node
```

Binary lookups are defined in `backend/config/pdftools.php`.

The frontend proxies `/api` to `http://localhost:8000` (see `frontend/vite.config.ts`).

## Running the app

Run these three processes together:

```bash
# 1. API
cd backend && php artisan serve

# 2. Queue worker (the queue names are required)
cd backend && php artisan queue:work --queue=light,heavy --tries=1

# 3. Frontend
cd frontend && npm run dev
```

Open <http://localhost:5173>.

> **Important:** the worker must listen to both queues (`--queue=light,heavy`). A worker started without them never picks up any job, and uploads sit at "Queued 0%".

For automatic cleanup of expired files, run the scheduler (every minute in production):

```bash
php artisan schedule:work
```

This runs `pdf:cleanup-expired` every 15 minutes.

## Developer API

Every tool is available as a REST endpoint.

1. Create an account at `/developers/register` and generate a key in the dashboard.
2. Send the key as a bearer token.

```bash
curl -X POST https://your-domain/api/v1/tools/compress \
  -H "Authorization: Bearer pdfh_live_xxxxxxxx" \
  -F "files[]=@report.pdf"
# => {"job_id":"..."}

curl https://your-domain/api/v1/jobs/{job_id} \
  -H "Authorization: Bearer pdfh_live_xxxxxxxx"
# => {"status":"completed","download_url":"..."}
```

| Plan | Monthly quota |
| --- | --- |
| Free | 100 files |
| Starter | 1,000 files |
| Pro | 10,000 files |

Paid plans are shown as "coming soon" until a payment gateway is connected. Quota is charged per input file and only after the upload passes validation, so rejected files never cost quota. Optional webhooks notify your server when a job completes or fails. Full reference and an interactive tester live at `/developers/docs`.

## Privacy and security

- Files are deleted one hour after processing, and download links are signed and time-limited.
- Uploads are validated by type and size on the server.
- HTML to Image blocks localhost and private network addresses to prevent server-side request forgery.
- API keys are stored as SHA-256 hashes and shown only once at creation.
- Dashboard passwords must be strong (length, mixed case, number, symbol, no common passwords).
- Anonymous uploads are rate limited per IP (successful uploads only).

To report a vulnerability, please email the maintainers privately instead of opening a public issue.

## SEO, GEO and AI visibility

The frontend is a single-page app, so the build step makes it search-friendly:

- **Prerendered HTML for every public route** (`dist/<route>/index.html`) with its own title, description, canonical URL, Open Graph and Twitter tags, and crawlable content.
- **Structured data (JSON-LD):** `Organization`, `WebSite`, `ItemList` and `FAQPage` on the home page, and `WebApplication`, `HowTo`, `FAQPage` and `BreadcrumbList` on every tool.
- **`sitemap.xml`, `robots.txt`, `llms.txt` and `llms-full.txt`** are generated at build time from one route registry (`frontend/src/lib/seoRoutes.ts`). Search engines and AI assistants (GPTBot, ClaudeBot, PerplexityBot, Google-Extended and others) are explicitly welcome.
- **Answer-first content** on every tool page: how-to steps, when to use it, FAQs and related tools.
- **Privacy of private pages:** login, register and the dashboard are `noindex`, and API responses send `X-Robots-Tag: noindex`.
- **Web app manifest, social card (`og-image.png`) and icons** in `frontend/public`.

Set your production domain before building, since canonical URLs and the sitemap use it:

```bash
cd frontend
VITE_SITE_URL=https://your-domain.com npm run build
```

To add a page to the sitemap, add it to `seoRoutes.ts`. To keep AI crawlers out, remove their blocks from the `AI_BOTS` list in `frontend/vite.config.ts`.

## Internationalisation

Translations live in `frontend/src/i18n/locales/` (`en`, `ur`, `hi`, `ar`, `es`, `fr`). Arabic and Urdu switch the whole interface to right-to-left automatically. Missing keys fall back to English. To add a language, create a locale file and register it in `frontend/src/i18n/index.ts`.

## Project structure

```
.
├── backend/                 Laravel API
│   ├── app/
│   │   ├── Http/            Controllers, middleware (API key auth, upload throttle)
│   │   ├── Jobs/            One queued job per tool
│   │   ├── Services/        Pdf/ and Image/ processing logic
│   │   └── Models/          PdfJob, UploadedFile, ApiKey, User
│   ├── bin/                 Bundled helpers (Real-ESRGAN, headless renderer)
│   ├── config/pdftools.php  Paths to external binaries
│   ├── python/              rembg and OpenCV scripts
│   └── routes/api.php
├── frontend/                React SPA
│   └── src/
│       ├── pages/           Home, tool pages, developer portal
│       ├── components/      Shared UI (dropzone, progress, menus)
│       ├── lib/             API client, tool catalogue, helpers
│       └── i18n/            Locale files
└── TECHNICAL_PLAN.md        Original technical plan
```

## Testing and quality

```bash
# Backend
cd backend && php artisan test
cd backend && ./vendor/bin/pint        # code style

# Frontend
cd frontend && npx tsc -b --noEmit     # type check
cd frontend && npm run build           # production build
```

## Deployment notes

- Set `APP_ENV=production` and `APP_DEBUG=false`.
- Build the frontend with `VITE_SITE_URL=https://your-domain.com npm run build` and serve `frontend/dist` as static files, with `/api` routed to Laravel. The bundled `.htaccess` serves prerendered pages and falls back to `app.html` for client-side routes. On Nginx use `try_files $uri $uri/index.html /app.html;`.
- After deploying, submit `https://your-domain.com/sitemap.xml` in Google Search Console and Bing Webmaster Tools.
- Run the queue worker under a process manager such as Supervisor or systemd, and restart it after every deploy (`php artisan queue:restart`).
- Add a cron entry for the scheduler: `* * * * * php /path/to/backend/artisan schedule:run`.
- Install the command line tools your enabled features need (Ghostscript, qpdf, Tesseract, LibreOffice, Chrome).
- Make sure `storage/` is writable and, for large uploads, raise `upload_max_filesize` and `post_max_size` above 50 MB.

## Troubleshooting

| Symptom | Likely cause and fix |
| --- | --- |
| Upload stays at "Queued 0%" | The queue worker is not running, or was started without `--queue=light,heavy`. |
| Port 8000 already in use | Start the API on another port and point the Vite proxy at it. |
| Merge fails on a PDF | Encrypted PDFs cannot be merged. Unlock them first. |
| HTML to Image shows missing images | Install Chrome or Edge, or set `RENDER_BROWSER_BINARY`. |
| Upscale Image is slow or fails | It needs a Vulkan-capable GPU. Large images are rejected (about 1500 x 1000 px maximum). |
| Compress returns the same size | The PDF is already optimised, so the original is returned. |

## Contributing

Contributions are welcome.

1. Fork the repository and create a feature branch.
2. Keep changes focused, and follow the existing code style (Laravel Pint for PHP, strict TypeScript for the frontend).
3. Add or update tests where it makes sense.
4. Open a pull request describing what changed and why.

## Third-party software and licences

PDFHives is MIT licensed, but it uses and ships third-party components under their own licences:

- [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) (BSD 3-Clause), see `backend/bin/realesrgan/SOURCES.md`
- [Anton](https://fonts.google.com/specimen/Anton) and [Inter](https://fonts.google.com/specimen/Inter) fonts (SIL Open Font License 1.1), see `backend/resources/fonts/SOURCES.md`
- Ghostscript is AGPL, qpdf is Apache 2.0 and Tesseract is Apache 2.0. They are called as separate command line programs and are not bundled. If you distribute or host this software, review each licence for your situation.
- PHP and JavaScript dependencies are listed in `backend/composer.json` and `frontend/package.json`.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 CoreHives.
