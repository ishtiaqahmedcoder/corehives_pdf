import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Menu, X } from 'lucide-react'
import { PdfToolsMenu } from '@/components/PdfToolsMenu'
import { ImageToolsMenu } from '@/components/ImageToolsMenu'
import { Footer } from '@/components/Footer'
import { Logo } from '@/components/Logo'
import { RouteSeo } from '@/components/RouteSeo'
import { ToolSeoContent } from '@/components/ToolSeoContent'
import { APP_NAME } from '@/lib/brand'

function useTheme() {
  const [dark, setDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return { dark, toggle: () => setDark((d) => !d) }
}

// Hub pages reachable straight from the main nav, the self-contained auth cards,
// and the dashboard (which has its own sidebar nav) already offer their own way
// around, so a "Back" pill would be redundant there (or visually disconnected).
const NO_BACK_PATHS = new Set(['/', '/images', '/developers', '/developers/login', '/developers/register'])

function BackButton() {
  const navigate = useNavigate()
  const location = useLocation()

  if (NO_BACK_PATHS.has(location.pathname) || location.pathname.startsWith('/developers/dashboard')) return null

  function handleBack() {
    if (location.key === 'default') {
      navigate('/')
    } else {
      navigate(-1)
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className="mb-5 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium"
      style={{ borderColor: 'var(--border)', color: 'var(--text-h)' }}
    >
      <ArrowLeft className="h-4 w-4" />
      Back
    </button>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { dark, toggle } = useTheme()
  const { t } = useTranslation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()

  // Close the mobile menu whenever the route changes.
  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  const mobileLinks = [
    { to: '/merge', label: t('nav.mergePdf'), newTab: false },
    { to: '/', label: t('nav.pdfTools', 'PDF Tools'), newTab: false },
    { to: '/images', label: t('nav.imageTools', 'Image Tools'), newTab: false },
    { to: '/developers', label: 'API', newTab: true },
  ]

  return (
    <div className="flex min-h-svh flex-col">
      <RouteSeo />
      <header className="sticky top-0 z-40 border-b backdrop-blur" style={{ borderColor: 'var(--border)', background: 'color-mix(in srgb, var(--bg) 85%, transparent)' }}>
        <div className="flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-6 sm:py-3.5 lg:px-10">
          <Link to="/" className="flex items-center gap-2.5 font-semibold" style={{ color: 'var(--text-h)' }}>
            <Logo />
            <span>{APP_NAME}</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to="/merge"
              className="rounded-full px-3 py-1.5 text-sm font-medium"
              style={{ color: 'var(--text-h)' }}
            >
              {t('nav.mergePdf')}
            </Link>
            <PdfToolsMenu />
            <ImageToolsMenu />
            <Link
              to="/developers"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full px-3 py-1.5 text-sm font-medium"
              style={{ color: 'var(--text-h)' }}
            >
              API
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="ml-2 rounded-full border px-3 py-1.5 text-sm"
              style={{ borderColor: 'var(--border)' }}
              aria-label={t('nav.toggleTheme')}
            >
              {dark ? '☀️' : '🌙'}
            </button>
          </nav>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={toggle}
              className="rounded-full border px-3 py-1.5 text-sm"
              style={{ borderColor: 'var(--border)' }}
              aria-label={t('nav.toggleTheme')}
            >
              {dark ? '☀️' : '🌙'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="rounded-full border p-2"
              style={{ borderColor: 'var(--border)', color: 'var(--text-h)' }}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="border-t px-4 py-3 md:hidden" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
            <ul className="space-y-1">
              {mobileLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="block rounded-lg px-3 py-2.5 text-[15px] font-medium"
                    style={{ color: 'var(--text-h)' }}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main className="w-full min-w-0 flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
        <BackButton />
        {children}
        <ToolSeoContent />
      </main>

      <Footer />
    </div>
  )
}
