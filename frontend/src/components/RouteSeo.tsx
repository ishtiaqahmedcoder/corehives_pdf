import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { setMetaTag } from '@/hooks/usePageMeta'
import { OG_IMAGE, absoluteUrl, findSeoRoute, isPrivatePath, jsonLdFor } from '@/lib/seoRoutes'

const INDEX_ROBOTS = 'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1'

/**
 * Keeps canonical URL, robots directives, social tags and JSON-LD structured
 * data in sync with the current route. Title and description are handled by
 * usePageMeta so pages can keep translating them.
 */
export function RouteSeo() {
  const { pathname } = useLocation()

  useEffect(() => {
    const route = findSeoRoute(pathname)
    const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
    const url = absoluteUrl(clean)
    const noindex = isPrivatePath(pathname) || !route || route.noindex

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = url

    setMetaTag('robots', noindex ? 'noindex,nofollow' : INDEX_ROBOTS)
    setMetaTag('og:url', url, 'property')
    setMetaTag('og:type', 'website', 'property')
    setMetaTag('og:site_name', 'PDFHives', 'property')
    setMetaTag('og:image', OG_IMAGE, 'property')
    setMetaTag('og:image:width', '1200', 'property')
    setMetaTag('og:image:height', '630', 'property')
    setMetaTag('twitter:card', 'summary_large_image')
    setMetaTag('twitter:image', OG_IMAGE)

    document.querySelectorAll('script[data-seo-jsonld]').forEach((el) => el.remove())
    if (route && !noindex) {
      for (const schema of jsonLdFor(route)) {
        const script = document.createElement('script')
        script.type = 'application/ld+json'
        script.setAttribute('data-seo-jsonld', '')
        script.text = JSON.stringify(schema)
        document.head.appendChild(script)
      }
    }
  }, [pathname])

  return null
}
