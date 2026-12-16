import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { APP_NAME } from '@/lib/brand'
import { findSeoRoute } from '@/lib/seoRoutes'

export function setMetaTag(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

/**
 * Sets the document title and meta description for the current page, restoring
 * the previous title on unmount. For English, public routes use the curated
 * SEO title and description from the route registry, so the browser and the
 * prerendered HTML agree. Other languages use the translated title passed in.
 */
export function usePageMeta(title: string, description?: string) {
  const { pathname } = useLocation()
  const { i18n } = useTranslation()
  const isEnglish = (i18n.resolvedLanguage ?? 'en') === 'en'

  useEffect(() => {
    const route = isEnglish ? findSeoRoute(pathname) : undefined
    const fullTitle = route?.title ?? `${title} | ${APP_NAME}`
    const fullDescription = route?.description ?? description

    const previousTitle = document.title
    document.title = fullTitle

    setMetaTag('og:title', fullTitle, 'property')
    setMetaTag('twitter:title', fullTitle)
    if (fullDescription) {
      setMetaTag('description', fullDescription)
      setMetaTag('og:description', fullDescription, 'property')
      setMetaTag('twitter:description', fullDescription)
    }

    return () => {
      document.title = previousTitle
    }
  }, [title, description, pathname, isEnglish])
}
