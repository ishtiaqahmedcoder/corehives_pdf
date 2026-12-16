import { defineConfig, createServer, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import fs from 'fs'

/* -------------------------------------------------------------------------- */
/* SEO build step: prerendered HTML per route, sitemap.xml, robots.txt, llms   */
/* -------------------------------------------------------------------------- */

interface FaqLike { question: string; answer: string }
interface StepLike { name: string; text: string }
interface RouteLike {
  path: string
  title: string
  description: string
  kind: string
  name: string
  noindex?: boolean
  priority: number
  changefreq: string
  slug?: string
  categoryLabel?: string
  accepts?: string
  produces?: string
  useFor?: string
  steps?: StepLike[]
  faqs?: FaqLike[]
}
interface SeoModule {
  SITE_URL: string
  SITE_NAME: string
  COMPANY: string
  CONTACT_EMAIL: string
  OG_IMAGE: string
  SEO_ROUTES: RouteLike[]
  absoluteUrl: (path: string) => string
  jsonLdFor: (route: RouteLike) => Record<string, unknown>[]
  relatedTools: (route: RouteLike, limit?: number) => RouteLike[]
}

const esc = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** JSON-LD must not be able to close its own <script> tag. */
const safeJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')

const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'Bingbot', 'DuckDuckBot',
  'CCBot', 'cohere-ai', 'MistralAI-User', 'meta-externalagent', 'Amazonbot',
]

function seoPrerender(): Plugin {
  let root = process.cwd()
  let outDir = 'dist'

  return {
    name: 'pdfhives-seo-prerender',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      root = config.root
      outDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      const server = await createServer({
        configFile: false,
        root,
        logLevel: 'silent',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false },
        resolve: { alias: { '@': path.resolve(root, './src') } },
        optimizeDeps: { noDiscovery: true },
      })

      try {
        const seo = (await server.ssrLoadModule('/src/lib/seoRoutes.ts')) as unknown as SeoModule
        const toolsMod = (await server.ssrLoadModule('/src/lib/tools.ts')) as unknown as {
          TOOLS: { slug: string; label: string; description: string; to: string; category: string; ready: boolean }[]
          CATEGORIES: string[]
          CATEGORY_LABELS: Record<string, string>
        }
        const imageMod = (await server.ssrLoadModule('/src/lib/imageTools.ts')) as unknown as {
          IMAGE_TOOLS: { label: string; description: string; to: string; ready: boolean }[]
        }

        const templatePath = path.join(outDir, 'index.html')
        const template = fs.readFileSync(templatePath, 'utf-8')
        const today = new Date().toISOString().slice(0, 10)
        const { SITE_URL, SITE_NAME, SEO_ROUTES, absoluteUrl, jsonLdFor } = seo

        /* ---------- head + body for one route ---------- */
        const stripSeoTags = (html: string) =>
          html
            .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
            .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, '')
            .replace(/<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[\s\S]*?\/>\s*/gi, '')

        const navHtml = `<nav aria-label="Main"><a href="/">${SITE_NAME}</a> | <a href="/merge">Merge PDF</a> | <a href="/compress">Compress PDF</a> | <a href="/images">Image tools</a> | <a href="/developers">Developer API</a></nav>`

        const toolLinks = (category: string) =>
          toolsMod.TOOLS.filter((t) => t.category === category && t.ready)
            .map((t) => `<li><a href="${t.to}">${esc(t.label)}</a>: ${esc(t.description)}</li>`)
            .join('')

        const faqHtml = (faqs: FaqLike[]) =>
          faqs.map((f) => `<h3>${esc(f.question)}</h3><p>${esc(f.answer)}</p>`).join('')

        const bodyFor = (route: RouteLike): string => {
          let main = ''
          if (route.kind === 'home') {
            main += `<h1>Every PDF tool you need. Free. Forever.</h1><p>${esc(route.description)}</p>`
            for (const cat of toolsMod.CATEGORIES) {
              main += `<h2>${esc(toolsMod.CATEGORY_LABELS[cat])}</h2><ul>${toolLinks(cat)}</ul>`
            }
            main += `<h2>Image tools</h2><ul>${imageMod.IMAGE_TOOLS.filter((t) => t.ready)
              .map((t) => `<li><a href="${t.to}">${esc(t.label)}</a>: ${esc(t.description)}</li>`)
              .join('')}</ul>`
            main += `<h2>Frequently asked questions</h2>${faqHtml(route.faqs ?? [])}`
          } else if (route.kind === 'tool' || route.kind === 'imageTool') {
            main += `<h1>${esc(route.name)}</h1><p>${esc(route.description)}</p>`
            main += `<h2>How to use ${esc(route.name)} online</h2><ol>${(route.steps ?? [])
              .map((s) => `<li><strong>${esc(s.name)}.</strong> ${esc(s.text)}</li>`)
              .join('')}</ol>`
            main += `<p>Use ${esc(route.name)} when ${esc(route.useFor ?? '')}. It works with ${esc(route.accepts ?? '')} and gives you ${esc(route.produces ?? '')}.</p>`
            main += `<h2>${esc(route.name)} FAQ</h2>${faqHtml(route.faqs ?? [])}`
            main += `<h2>Related tools</h2><ul>${seo.relatedTools(route).map((r) => `<li><a href="${r.path}">${esc(r.name)}</a></li>`).join('')}</ul>`
          } else if (route.kind === 'hub') {
            main += `<h1>${esc(route.name)}</h1><p>${esc(route.description)}</p><ul>${imageMod.IMAGE_TOOLS.filter((t) => t.ready)
              .map((t) => `<li><a href="${t.to}">${esc(t.label)}</a>: ${esc(t.description)}</li>`)
              .join('')}</ul>`
          } else {
            main += `<h1>${esc(route.name)}</h1><p>${esc(route.description)}</p>`
          }
          return `<div class="seo-prerender" style="max-width:860px;margin:0 auto;padding:24px;font-family:Inter,system-ui,sans-serif;line-height:1.6;color:#3f3d4a">${navHtml}<main>${main}</main></div>`
        }

        const pageHtml = (route: RouteLike): string => {
          const url = absoluteUrl(route.path)
          const robots = route.noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'
          const head = [
            `<title>${esc(route.title)}</title>`,
            `<meta name="description" content="${esc(route.description)}" />`,
            `<meta name="robots" content="${robots}" />`,
            `<link rel="canonical" href="${url}" />`,
            `<meta property="og:type" content="website" />`,
            `<meta property="og:site_name" content="${SITE_NAME}" />`,
            `<meta property="og:title" content="${esc(route.title)}" />`,
            `<meta property="og:description" content="${esc(route.description)}" />`,
            `<meta property="og:url" content="${url}" />`,
            `<meta property="og:image" content="${seo.OG_IMAGE}" />`,
            `<meta property="og:image:width" content="1200" />`,
            `<meta property="og:image:height" content="630" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            `<meta name="twitter:title" content="${esc(route.title)}" />`,
            `<meta name="twitter:description" content="${esc(route.description)}" />`,
            `<meta name="twitter:image" content="${seo.OG_IMAGE}" />`,
            ...(route.noindex ? [] : jsonLdFor(route).map((s) => `<script type="application/ld+json" data-seo-jsonld>${safeJson(s)}</script>`)),
          ].join('\n    ')

          return stripSeoTags(template)
            .replace('</head>', `    ${head}\n  </head>`)
            .replace('<div id="root"></div>', `<div id="root">${bodyFor(route)}</div>`)
        }

        /* ---------- write prerendered pages ---------- */
        for (const route of SEO_ROUTES) {
          const html = pageHtml(route)
          if (route.path === '/') {
            fs.writeFileSync(templatePath, html)
          } else {
            const dir = path.join(outDir, route.path.replace(/^\//, ''))
            fs.mkdirSync(dir, { recursive: true })
            fs.writeFileSync(path.join(dir, 'index.html'), html)
          }
        }

        // Neutral shell for client-only routes (dashboard, unknown URLs): never indexed.
        const shell = stripSeoTags(template.replace(/<div id="root">[\s\S]*?<\/div>\s*<noscript>/, '<div id="root"></div>\n    <noscript>'))
          .replace('</head>', `    <title>${SITE_NAME}</title>\n    <meta name="robots" content="noindex,nofollow" />\n  </head>`)
        fs.writeFileSync(path.join(outDir, 'app.html'), shell)

        /* ---------- sitemap.xml ---------- */
        const indexable = SEO_ROUTES.filter((r) => !r.noindex && r.kind !== 'private')
        const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable
          .map((r) => `  <url>\n    <loc>${absoluteUrl(r.path)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority.toFixed(1)}</priority>\n  </url>`)
          .join('\n')}\n</urlset>\n`
        fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap)

        /* ---------- robots.txt ---------- */
        const robots = [
          '# PDFHives welcomes search engines and AI assistants.',
          '# Private areas are excluded; everything else may be crawled and cited.',
          '',
          'User-agent: *',
          'Allow: /',
          'Disallow: /api/',
          'Disallow: /developers/dashboard',
          '',
          ...AI_BOTS.flatMap((bot) => [`User-agent: ${bot}`, 'Allow: /', 'Disallow: /api/', 'Disallow: /developers/dashboard', '']),
          `Sitemap: ${SITE_URL}/sitemap.xml`,
          '',
        ].join('\n')
        fs.writeFileSync(path.join(outDir, 'robots.txt'), robots)

        /* ---------- llms.txt and llms-full.txt (answer engine optimisation) ---------- */
        const toolRoutes = SEO_ROUTES.filter((r) => r.kind === 'tool')
        const imageRoutes = SEO_ROUTES.filter((r) => r.kind === 'imageTool')
        const line = (r: RouteLike) => `- [${r.name}](${absoluteUrl(r.path)}): ${r.description}`

        const llms = [
          `# ${SITE_NAME}`,
          '',
          `> ${SITE_NAME} is a free online toolkit of 35+ PDF and image tools by ${seo.COMPANY}. No signup, no watermark, and every uploaded file is permanently deleted one hour after processing. A REST API exposes every tool to developers.`,
          '',
          '## PDF tools',
          ...toolRoutes.map(line),
          '',
          '## Image tools',
          ...imageRoutes.map(line),
          '',
          '## Developers',
          `- [Developer API](${absoluteUrl('/developers')}): REST API for every tool, with a free plan, API keys, quotas and webhooks.`,
          `- [API documentation](${absoluteUrl('/developers/docs')}): authentication, request flow, job status, errors, webhooks and every endpoint.`,
          '',
          '## Company and policies',
          `- [About](${absoluteUrl('/about')}): who builds ${SITE_NAME} and why the tools are free.`,
          `- [Privacy policy](${absoluteUrl('/privacy')}): how files and data are handled.`,
          `- [Terms](${absoluteUrl('/terms')})`,
          `- [Contact](${absoluteUrl('/contact')}): ${seo.CONTACT_EMAIL}`,
          '',
          '## Optional',
          `- [Full content for AI assistants](${SITE_URL}/llms-full.txt)`,
          `- [Sitemap](${SITE_URL}/sitemap.xml)`,
          '',
        ].join('\n')
        fs.writeFileSync(path.join(outDir, 'llms.txt'), llms)

        const section = (r: RouteLike) =>
          [
            `### ${r.name}`,
            `URL: ${absoluteUrl(r.path)}`,
            r.description,
            `Accepts: ${r.accepts}. Produces: ${r.produces}. Use it when ${r.useFor}.`,
            `How it works: ${(r.steps ?? []).map((s, i) => `${i + 1}. ${s.name}. ${s.text}`).join(' ')}`,
            `API endpoint: POST ${SITE_URL}/api/v1/tools/${r.slug}`,
            '',
          ].join('\n')

        const home = SEO_ROUTES.find((r) => r.path === '/')
        const llmsFull = [
          `# ${SITE_NAME}: full reference`,
          '',
          `> ${home?.description}`,
          '',
          '## Key facts',
          `- Publisher: ${seo.COMPANY} (${seo.CONTACT_EMAIL}).`,
          '- Price: free. No signup, no watermark. The site is funded by advertising.',
          '- Limits: up to 20 accepted uploads per hour per visitor and 50 MB per file.',
          '- Privacy: files are sent over an encrypted connection and permanently deleted one hour after processing. They are never read, sold or shared.',
          '- Languages: English, Urdu, Hindi, Arabic, Spanish and French.',
          '- Works in any modern browser on desktop, tablet and mobile. Nothing to install.',
          '',
          '## Developer API',
          `- Base URL: ${SITE_URL}/api/v1`,
          '- Authentication: send your key as "Authorization: Bearer pdfh_live_...".',
          '- Flow: POST a tool endpoint with multipart form data, receive a job_id, poll GET /jobs/{job_id} until status is completed, then download from the signed download_url. Optional webhooks notify your server.',
          '- Plans: Free (100 files per month). Starter (1,000) and Pro (10,000) are announced, with billing coming soon.',
          '- Quota is charged per input file, only after the upload passes validation.',
          `- Documentation: ${absoluteUrl('/developers/docs')}`,
          '',
          '## PDF tools',
          '',
          ...toolRoutes.map(section),
          '## Image tools',
          '',
          ...imageRoutes.map(section),
          '## Frequently asked questions',
          '',
          ...(home?.faqs ?? []).map((f) => `**${f.question}**\n${f.answer}\n`),
        ].join('\n')
        fs.writeFileSync(path.join(outDir, 'llms-full.txt'), llmsFull)

        console.log(`\nSEO: prerendered ${SEO_ROUTES.length} pages, sitemap (${indexable.length} URLs), robots.txt, llms.txt, llms-full.txt`)
      } finally {
        await server.close()
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seoPrerender()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
