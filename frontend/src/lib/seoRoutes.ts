/**
 * Single source of truth for SEO: page titles, descriptions, structured data,
 * FAQ and how-to content for every public route. It is used at runtime (meta
 * tags, JSON-LD, on-page content) and at build time (prerendered HTML, sitemap,
 * llms.txt), so crawlers and users always see the same thing.
 *
 * Keep this file free of JSX and browser-only code: the build runs it in Node.
 */
import { TOOLS, CATEGORY_LABELS } from '@/lib/tools'
import { IMAGE_TOOLS } from '@/lib/imageTools'
import en from '@/i18n/locales/en.json'

export const SITE_URL: string = (
  ((import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SITE_URL as string | undefined) ??
  'https://corehives.com'
).replace(/\/$/, '')

export const SITE_NAME = 'PDFHives'
export const COMPANY = 'CoreHives'
export const CONTACT_EMAIL = 'hello@corehives.com'
export const OG_IMAGE = `${SITE_URL}/og-image.png`

export type RouteKind = 'home' | 'tool' | 'imageTool' | 'hub' | 'page' | 'developer' | 'private'

export interface FaqEntry {
  question: string
  answer: string
}

export interface HowToStep {
  name: string
  text: string
}

export interface SeoRoute {
  path: string
  title: string
  description: string
  kind: RouteKind
  /** Short name used in breadcrumbs, headings and link text. */
  name: string
  noindex?: boolean
  priority: number
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly'
  /** Tools only */
  slug?: string
  categoryLabel?: string
  accepts?: string
  produces?: string
  useFor?: string
  steps?: HowToStep[]
  faqs?: FaqEntry[]
}

/** What each tool accepts and produces, and one concrete reason to use it. */
const TOOL_META: Record<string, { accepts: string; produces: string; useFor: string }> = {
  merge: { accepts: 'PDF files', produces: 'one merged PDF', useFor: 'you need to join contracts, scans or chapters into a single file in a specific order' },
  split: { accepts: 'a PDF file', produces: 'a ZIP of PDF files', useFor: 'you want to send only part of a long document, or separate one page per file' },
  'remove-pages': { accepts: 'a PDF file', produces: 'a shorter PDF', useFor: 'a document contains blank, duplicate or private pages you want to drop' },
  'extract-pages': { accepts: 'a PDF file', produces: 'a new PDF with the chosen pages', useFor: 'you only need a few pages from a large report or e-book' },
  organize: { accepts: 'a PDF file', produces: 'a reordered PDF', useFor: 'pages are in the wrong order or need rotating before you share the file' },
  rotate: { accepts: 'a PDF file', produces: 'a rotated PDF', useFor: 'a scan came out sideways or upside down' },
  compress: { accepts: 'a PDF file', produces: 'a smaller PDF', useFor: 'a file is too big to email or upload to a form with a size limit' },
  ocr: { accepts: 'a scanned PDF', produces: 'a searchable PDF', useFor: 'you need to search, select or copy text from a scanned document' },
  'jpg-to-pdf': { accepts: 'JPG or PNG images', produces: 'one PDF', useFor: 'you want to turn photos or screenshots into a single document' },
  'pdf-to-word': { accepts: 'a PDF file', produces: 'an editable Word (.docx) file', useFor: 'you need to edit the text of a PDF without retyping it' },
  'pdf-to-ppt': { accepts: 'a PDF file', produces: 'a PowerPoint (.pptx) file', useFor: 'you want to reuse the pages of a PDF as presentation slides' },
  'pdf-to-excel': { accepts: 'a PDF file', produces: 'an Excel (.xlsx) file', useFor: 'tables and figures are trapped inside a PDF report' },
  'word-to-pdf': { accepts: 'a Word file (.doc or .docx)', produces: 'a PDF', useFor: 'you want a document that looks the same on every device' },
  'ppt-to-pdf': { accepts: 'a PowerPoint file (.ppt or .pptx)', produces: 'a PDF', useFor: 'you need to share slides without exposing the editable file' },
  'excel-to-pdf': { accepts: 'an Excel file (.xls or .xlsx)', produces: 'a PDF', useFor: 'you want to print or share a spreadsheet in a fixed layout' },
  'pdf-to-markdown': { accepts: 'a PDF file', produces: 'a Markdown (.md) file', useFor: 'you want clean text for notes, documentation or AI tools' },
  watermark: { accepts: 'a PDF file', produces: 'a watermarked PDF', useFor: 'you want to mark a document as draft, confidential or yours' },
  'page-numbers': { accepts: 'a PDF file', produces: 'a numbered PDF', useFor: 'a report or thesis needs page numbers before printing' },
  edit: { accepts: 'a PDF file', produces: 'an edited PDF', useFor: 'you need to add a line of text or a correction to a finished PDF' },
  crop: { accepts: 'a PDF file', produces: 'a cropped PDF', useFor: 'wide margins or scanner borders waste space on every page' },
  sign: { accepts: 'a PDF file and your signature', produces: 'a signed PDF', useFor: 'you need to sign a form or contract without printing it' },
  protect: { accepts: 'a PDF file', produces: 'a password-protected PDF', useFor: 'a document contains sensitive information that only certain people should open' },
  unlock: { accepts: 'a password-protected PDF', produces: 'an unlocked PDF', useFor: 'you know the password and want to stop typing it every time' },
  batch: { accepts: 'up to 20 PDF files', produces: 'a ZIP of processed PDFs', useFor: 'you need to compress, rotate or watermark many files in one go' },
  'compress-image': { accepts: 'JPG or PNG images', produces: 'a smaller image', useFor: 'photos slow down your website or exceed an upload limit' },
  'resize-image': { accepts: 'JPG or PNG images', produces: 'a resized image', useFor: 'a form, profile or store listing needs exact dimensions' },
  'rotate-image': { accepts: 'JPG or PNG images', produces: 'a rotated image', useFor: 'a photo was saved sideways' },
  'convert-to-jpg': { accepts: 'PNG, GIF or WebP images', produces: 'a JPG image', useFor: 'a site or device only accepts JPG files' },
  'crop-image': { accepts: 'JPG or PNG images', produces: 'a cropped image', useFor: 'you want to trim a photo to the part that matters' },
  'convert-from-jpg': { accepts: 'JPG images', produces: 'a PNG, GIF or WebP image', useFor: 'you need transparency support or a different image format' },
  'watermark-image': { accepts: 'JPG or PNG images', produces: 'a watermarked image', useFor: 'you want to protect photos you publish online' },
  'photo-editor': { accepts: 'JPG or PNG images', produces: 'an edited image', useFor: 'you need quick adjustments and text on a photo without installing software' },
  'meme-generator': { accepts: 'JPG or PNG images', produces: 'a meme image', useFor: 'you want to add top and bottom captions to any picture' },
  'upscale-image': { accepts: 'JPG or PNG images', produces: 'a 4x larger image', useFor: 'a small or low-resolution photo needs to look sharper at a bigger size' },
  'remove-background': { accepts: 'JPG or PNG images', produces: 'a transparent PNG', useFor: 'you need a product or portrait photo without its background' },
  'blur-face': { accepts: 'JPG or PNG images', produces: 'an image with blurred faces', useFor: 'you want to protect the privacy of people in a photo before sharing it' },
  'html-to-image': { accepts: 'a public web page URL', produces: 'a JPG or PNG screenshot', useFor: 'you need a full-page screenshot of a website' },
}

function titleFor(label: string): string {
  return `${label} Online Free | ${SITE_NAME}`
}

function describe(description: string): string {
  return `${description} Free, no signup, no watermark.`
}

function toolFaqs(label: string, slug: string, accepts: string): FaqEntry[] {
  return [
    {
      question: `Is ${label} free to use?`,
      answer: `Yes. ${label} on ${SITE_NAME} is completely free, with no signup and no watermark. Each visitor can run up to 20 uploads per hour, with files up to 50 MB each.`,
    },
    {
      question: `Is it safe to use ${label} online?`,
      answer: `Your files travel over an encrypted connection, are processed automatically, and are permanently deleted from our servers one hour after processing. We never read, sell or share their contents.`,
    },
    {
      question: `Which files work with ${label}?`,
      answer: `${label} accepts ${accepts}, up to 50 MB per file.`,
    },
    {
      question: `Can I use ${label} on my phone?`,
      answer: `Yes. ${SITE_NAME} works in any modern browser on desktop, tablet and mobile, and there is nothing to install.`,
    },
    {
      question: `Can I automate ${label} in my own app?`,
      answer: `Yes. The ${SITE_NAME} Developer API exposes this tool at POST /api/v1/tools/${slug}, with a free plan, API keys, quotas and webhooks.`,
    },
  ]
}

function toolSteps(slug: string, accepts: string, produces: string): HowToStep[] {
  const download: HowToStep = {
    name: 'Download the result',
    text: `In a few seconds your file is ready to download (${produces}). The original is deleted automatically after one hour.`,
  }

  if (slug === 'html-to-image') {
    return [
      { name: 'Paste the page address', text: 'Enter the full public URL of the web page you want to capture, such as https://example.com.' },
      { name: 'Choose JPG or PNG', text: 'Pick the output format, then start the capture. Local and private addresses are not supported.' },
      download,
    ]
  }

  if (slug === 'sign') {
    return [
      { name: 'Upload your PDF', text: 'Drag and drop the PDF you need to sign, or click to browse your device.' },
      { name: 'Create and place your signature', text: 'Draw, type or upload your signature, then drag it to the exact spot on the page where it belongs.' },
      download,
    ]
  }

  return [
    { name: 'Upload your file', text: `Drag and drop ${accepts} into the box, or click to browse your device.` },
    { name: 'Adjust the options', text: 'Set any options the tool offers, such as a page range or password, then start the job.' },
    download,
  ]
}

const HOME_FAQ: FaqEntry[] = (en.home.faq as { q: string; a: string }[]).map((item) => ({ question: item.q, answer: item.a }))

function buildRoutes(): SeoRoute[] {
  const routes: SeoRoute[] = [
    {
      path: '/',
      kind: 'home',
      name: 'Home',
      title: `${SITE_NAME}: Free PDF and Image Tools Online, No Signup`,
      description:
        'Merge, split, compress, convert, sign and edit PDFs, and resize, compress and enhance images. 35+ free online tools, no signup, no watermark, files auto-deleted in 1 hour.',
      priority: 1.0,
      changefreq: 'weekly',
      faqs: HOME_FAQ,
    },
    {
      path: '/images',
      kind: 'hub',
      name: 'Image Tools',
      title: `Free Online Image Tools: Compress, Resize, Convert | ${SITE_NAME}`,
      description:
        'Compress, resize, crop, rotate, convert, watermark, upscale and edit images for free. Remove backgrounds, blur faces and screenshot web pages. No signup, no watermark.',
      priority: 0.9,
      changefreq: 'weekly',
    },
  ]

  for (const tool of TOOLS) {
    const meta = TOOL_META[tool.slug]
    if (!meta || !tool.ready) continue
    routes.push({
      path: tool.to,
      kind: 'tool',
      name: tool.label,
      slug: tool.slug,
      categoryLabel: CATEGORY_LABELS[tool.category],
      title: titleFor(tool.label),
      description: describe(tool.description),
      accepts: meta.accepts,
      produces: meta.produces,
      useFor: meta.useFor,
      steps: toolSteps(tool.slug, meta.accepts, meta.produces),
      faqs: toolFaqs(tool.label, tool.slug, meta.accepts),
      priority: 0.8,
      changefreq: 'monthly',
    })
  }

  for (const tool of IMAGE_TOOLS) {
    const meta = TOOL_META[tool.slug]
    if (!meta || !tool.ready) continue
    routes.push({
      path: tool.to,
      kind: 'imageTool',
      name: tool.label,
      slug: tool.slug,
      categoryLabel: 'Image Tools',
      title: titleFor(tool.label),
      description: describe(tool.description),
      accepts: meta.accepts,
      produces: meta.produces,
      useFor: meta.useFor,
      steps: toolSteps(tool.slug, meta.accepts, meta.produces),
      faqs: toolFaqs(tool.label, tool.slug, meta.accepts),
      priority: 0.7,
      changefreq: 'monthly',
    })
  }

  routes.push(
    {
      path: '/developers',
      kind: 'developer',
      name: 'Developer API',
      title: `PDF and Image Processing API for Developers | ${SITE_NAME}`,
      description:
        'Every PDFHives tool as a REST API: merge, compress, convert, OCR, watermark and more. Free plan, API keys, quotas, webhooks and interactive docs. No credit card required.',
      priority: 0.8,
      changefreq: 'monthly',
    },
    {
      path: '/developers/docs',
      kind: 'developer',
      name: 'API Documentation',
      title: `API Documentation: PDF and Image Endpoints | ${SITE_NAME}`,
      description:
        'Reference for the PDFHives REST API: authentication, the request flow, job status, errors, webhooks and every tool endpoint with examples and a live tester.',
      priority: 0.7,
      changefreq: 'monthly',
    },
    {
      path: '/about',
      kind: 'page',
      name: 'About',
      title: `About ${SITE_NAME} | Free PDF Tools by ${COMPANY}`,
      description: `${SITE_NAME} is a free, ad-supported home for everyday PDF and image tools, built by ${COMPANY}. Learn how we handle your files and why the tools stay free.`,
      priority: 0.5,
      changefreq: 'yearly',
    },
    {
      path: '/contact',
      kind: 'page',
      name: 'Contact',
      title: `Contact ${SITE_NAME} | Support and Feedback`,
      description: `Questions, feedback or partnership ideas? Get in touch with the ${SITE_NAME} team at ${CONTACT_EMAIL}.`,
      priority: 0.4,
      changefreq: 'yearly',
    },
    {
      path: '/privacy',
      kind: 'page',
      name: 'Privacy Policy',
      title: `Privacy Policy | ${SITE_NAME}`,
      description: `How ${SITE_NAME} handles your files and data: encrypted uploads, automatic deletion one hour after processing, and no selling or sharing of your content.`,
      priority: 0.3,
      changefreq: 'yearly',
    },
    {
      path: '/terms',
      kind: 'page',
      name: 'Terms and Conditions',
      title: `Terms and Conditions | ${SITE_NAME}`,
      description: `The terms for using ${SITE_NAME}'s free PDF and image tools and its Developer API.`,
      priority: 0.3,
      changefreq: 'yearly',
    },
    {
      path: '/cookies',
      kind: 'page',
      name: 'Cookie Policy',
      title: `Cookie Policy | ${SITE_NAME}`,
      description: `What cookies ${SITE_NAME} uses, why, and how you can control them.`,
      priority: 0.2,
      changefreq: 'yearly',
    },
    {
      path: '/blog',
      kind: 'page',
      name: 'Blog',
      title: `Blog | ${SITE_NAME}`,
      description: `Guides, product updates and tips for getting more out of ${SITE_NAME}.`,
      noindex: true, // placeholder page until real posts exist
      priority: 0.2,
      changefreq: 'monthly',
    },
    // Account pages: useful to users, worthless (and risky) in search results.
    { path: '/developers/login', kind: 'private', name: 'Log in', title: `Log in | ${SITE_NAME}`, description: 'Log in to your PDFHives developer account.', noindex: true, priority: 0, changefreq: 'yearly' },
    { path: '/developers/register', kind: 'private', name: 'Create account', title: `Create a developer account | ${SITE_NAME}`, description: 'Create a free PDFHives developer account and get an API key.', noindex: true, priority: 0, changefreq: 'yearly' },
  )

  return routes
}

export const SEO_ROUTES: SeoRoute[] = buildRoutes()

export function findSeoRoute(pathname: string): SeoRoute | undefined {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return SEO_ROUTES.find((r) => r.path === clean)
}

/** Any other path under these prefixes is private (dashboard etc.) and must not be indexed. */
export function isPrivatePath(pathname: string): boolean {
  return pathname.startsWith('/developers/dashboard')
}

export function absoluteUrl(path: string): string {
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`
}

export function relatedTools(route: SeoRoute, limit = 6): SeoRoute[] {
  const pool = SEO_ROUTES.filter((r) => r.kind === route.kind && r.path !== route.path)
  const sameCategory = pool.filter((r) => r.categoryLabel === route.categoryLabel)
  const rest = pool.filter((r) => r.categoryLabel !== route.categoryLabel)
  return [...sameCategory, ...rest].slice(0, limit)
}

// ---------------------------------------------------------------------------
// Structured data (JSON-LD)
// ---------------------------------------------------------------------------

type JsonLd = Record<string, unknown>

export function organizationSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: COMPANY,
    url: 'https://corehives.com',
    logo: `${SITE_URL}/favicon.svg`,
    email: CONTACT_EMAIL,
    brand: { '@type': 'Brand', name: SITE_NAME },
  }
}

export function websiteSchema(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    url: `${SITE_URL}/`,
    name: SITE_NAME,
    description: 'Free online PDF and image tools. No signup, no watermark, files deleted after one hour.',
    inLanguage: ['en', 'ur', 'hi', 'ar', 'es', 'fr'],
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}

function breadcrumbSchema(route: SeoRoute): JsonLd {
  const items: { name: string; path: string }[] = [{ name: 'Home', path: '/' }]
  if (route.kind === 'imageTool') items.push({ name: 'Image Tools', path: '/images' })
  if (route.path !== '/') items.push({ name: route.name, path: route.path })
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

function faqSchema(faqs: FaqEntry[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  }
}

export function jsonLdFor(route: SeoRoute): JsonLd[] {
  const url = absoluteUrl(route.path)
  const out: JsonLd[] = []

  if (route.kind === 'home') {
    out.push(organizationSchema(), websiteSchema())
    out.push({
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'PDF and image tools',
      itemListElement: SEO_ROUTES.filter((r) => r.kind === 'tool' || r.kind === 'imageTool').map((r, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: r.name,
        url: absoluteUrl(r.path),
      })),
    })
  } else {
    out.push(breadcrumbSchema(route))
  }

  if (route.kind === 'tool' || route.kind === 'imageTool') {
    out.push({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: `${route.name} (${SITE_NAME})`,
      url,
      description: route.description,
      applicationCategory: route.kind === 'imageTool' ? 'MultimediaApplication' : 'BusinessApplication',
      operatingSystem: 'Any (web browser)',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: ['en', 'ur', 'hi', 'ar', 'es', 'fr'],
    })
    if (route.steps) {
      out.push({
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: `How to use ${route.name} online`,
        description: route.description,
        totalTime: 'PT1M',
        estimatedCost: { '@type': 'MonetaryAmount', currency: 'USD', value: '0' },
        step: route.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.name, text: s.text })),
      })
    }
  }

  if (route.kind === 'hub') {
    out.push({
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: route.title,
      url,
      description: route.description,
      hasPart: SEO_ROUTES.filter((r) => r.kind === 'imageTool').map((r) => ({ '@type': 'WebPage', name: r.name, url: absoluteUrl(r.path) })),
    })
  }

  if (route.path === '/developers') {
    out.push({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: `${SITE_NAME} Developer API`,
      url,
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any',
      description: route.description,
      offers: [
        { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD', description: '100 files per month' },
      ],
      publisher: { '@id': `${SITE_URL}/#organization` },
    })
  }

  if (route.path === '/developers/docs') {
    out.push({ '@context': 'https://schema.org', '@type': 'TechArticle', headline: route.title, url, about: `${SITE_NAME} REST API`, publisher: { '@id': `${SITE_URL}/#organization` } })
  }

  if (route.path === '/about') out.push({ '@context': 'https://schema.org', '@type': 'AboutPage', name: route.title, url, about: { '@id': `${SITE_URL}/#organization` } })
  if (route.path === '/contact') out.push({ '@context': 'https://schema.org', '@type': 'ContactPage', name: route.title, url })
  if (['/privacy', '/terms', '/cookies'].includes(route.path)) out.push({ '@context': 'https://schema.org', '@type': 'WebPage', name: route.title, url, isPartOf: { '@id': `${SITE_URL}/#website` } })

  if (route.faqs && route.faqs.length > 0) out.push(faqSchema(route.faqs))

  return out
}
