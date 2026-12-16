import { Link, useLocation } from 'react-router-dom'
import { Faq } from '@/components/Faq'
import { findSeoRoute, relatedTools } from '@/lib/seoRoutes'

/**
 * Helpful, crawlable content shown under every tool: how it works, when to use
 * it, answers to common questions and links to related tools. The same data
 * powers the HowTo and FAQPage structured data, so nothing here is hidden.
 */
export function ToolSeoContent() {
  const { pathname } = useLocation()
  const route = findSeoRoute(pathname)

  if (!route || (route.kind !== 'tool' && route.kind !== 'imageTool') || !route.steps || !route.faqs) return null

  const related = relatedTools(route)

  return (
    <section className="mx-auto mt-20 max-w-3xl" aria-labelledby="seo-howto">
      <h2 id="seo-howto" className="text-2xl font-semibold" style={{ color: 'var(--text-h)' }}>
        How to use {route.name} online
      </h2>
      <ol className="mt-5 space-y-4">
        {route.steps.map((step, i) => (
          <li key={step.name} className="flex gap-4">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
              style={{ background: 'var(--accent)' }}
            >
              {i + 1}
            </span>
            <div>
              <h3 className="font-semibold" style={{ color: 'var(--text-h)' }}>
                {step.name}
              </h3>
              <p className="mt-1 text-sm leading-relaxed">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-8 text-[15px] leading-relaxed">
        Use {route.name} when {route.useFor}. It works with {route.accepts} and gives you {route.produces}, directly in your
        browser with no software to install and no account to create.
      </p>

      <h2 className="mt-14 text-2xl font-semibold" style={{ color: 'var(--text-h)' }}>
        {route.name} FAQ
      </h2>
      <div className="mt-4">
        <Faq items={route.faqs} />
      </div>

      {related.length > 0 && (
        <>
          <h2 className="mt-14 text-2xl font-semibold" style={{ color: 'var(--text-h)' }}>
            Related tools
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {related.map((r) => (
              <li key={r.path}>
                <Link
                  to={r.path}
                  className="block rounded-xl border px-4 py-3 text-sm font-medium transition-colors hover:border-[var(--accent)]"
                  style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-h)' }}
                >
                  {r.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
