import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Image, Code2, Upload, Settings2, Download, ShieldCheck, Infinity as InfinityIcon, Sparkles, ArrowUpRight, type LucideIcon } from 'lucide-react'
import { AdSlot } from '@/components/AdSlot'
import { ToolCard } from '@/components/ToolCard'
import { ToolIcon, type ToolIconColor } from '@/components/ToolIcon'
import { Faq, type FaqItem } from '@/components/Faq'
import { PromoBanner } from '@/components/PromoBanner'
import { CATEGORIES, CATEGORY_LABELS, toolsByCategory } from '@/lib/tools'
import { usePageMeta } from '@/hooks/usePageMeta'

const DISCOVERY_CARDS = [
  { to: '/images', icon: Image, color: 'fuchsia' as ToolIconColor, key: 'discoveryImage', newTab: true },
  { to: '/developers', icon: Code2, color: 'violet' as ToolIconColor, key: 'discoveryApi', newTab: true },
]

const STEP_META: { icon: LucideIcon; color: ToolIconColor }[] = [
  { icon: Upload, color: 'sky' },
  { icon: Settings2, color: 'amber' },
  { icon: Download, color: 'emerald' },
]

const STAT_ICONS: LucideIcon[] = [Sparkles, InfinityIcon, ShieldCheck]

interface Titled {
  title: string
  body?: string
  description?: string
  label?: string
  q?: string
  a?: string
}

const FILTER_KEYS: ('all' | (typeof CATEGORIES)[number])[] = ['all', ...CATEGORIES]

export function Home() {
  const { t } = useTranslation()
  usePageMeta(
    'Free PDF & Image Tools Online',
    'Merge, split, compress, convert, and edit PDFs and images for free. No signup, no watermark, no account needed.',
  )
  const [active, setActive] = useState<(typeof FILTER_KEYS)[number]>('all')
  const tools = toolsByCategory(active)

  const list = (key: string): Titled[] => {
    const value = t(`home.${key}`, { returnObjects: true })
    return Array.isArray(value) ? (value as Titled[]) : []
  }
  const steps = list('steps')
  const stats = list('stats')
  const faqItems: FaqItem[] = list('faq').map((item) => ({ question: item.q ?? '', answer: item.a ?? '' }))

  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-10 text-center"
      >
        <h1 className="text-5xl font-bold tracking-tight sm:text-6xl" style={{ color: 'var(--text-h)' }}>
          {t('home.title')}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-xl leading-relaxed" style={{ color: 'var(--text)' }}>
          {t('home.subtitle')}
        </p>
        <p className="mx-auto mt-2 max-w-2xl text-xl leading-relaxed" style={{ color: 'var(--text)' }}>
          {t(
            'home.subtitleExtra',
            'Merge, split, compress, convert, and sign PDFs, all in your browser, with no software to install and no account required.',
          )}
        </p>
      </motion.div>

      <div className="mb-8 flex flex-wrap justify-center gap-2.5">
        {FILTER_KEYS.map((key) => {
          const isActive = active === key
          const label = key === 'all' ? t('categories.all') : t(`categories.${key}`, CATEGORY_LABELS[key])
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActive(key)}
              className="rounded-full border px-5 py-2 text-[15px] font-medium transition-all hover:-translate-y-0.5 hover:shadow-md"
              style={
                isActive
                  ? { background: 'var(--accent)', borderColor: 'var(--accent)', color: '#fff' }
                  : { borderColor: 'var(--border)', color: 'var(--text-h)', background: 'var(--surface)' }
              }
            >
              {label}
            </button>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {tools.map((tool, i) => (
          <ToolCard key={tool.slug} tool={tool} index={i} />
        ))}
      </div>

      <section className="mt-16">
        <h2 className="text-center text-3xl font-semibold" style={{ color: 'var(--text-h)' }}>
          {t('home.moreTitle')}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-base" style={{ color: 'var(--text)' }}>
          {t('home.moreSubtitle')}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {DISCOVERY_CARDS.map((card) => (
            <Link
              key={card.to}
              to={card.to}
              {...(card.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              className="group relative flex items-start gap-4 rounded-2xl border p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            >
              <ToolIcon icon={card.icon} color={card.color} size="lg" className="group-hover:-translate-y-1 group-hover:scale-110" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-lg font-semibold" style={{ color: 'var(--text-h)' }}>
                    {t(`home.${card.key}.title`)}
                  </h3>
                  {card.newTab && (
                    <ArrowUpRight className="h-4 w-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-60" style={{ color: 'var(--text)' }} />
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                  {t(`home.${card.key}.description`)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <PromoBanner
        eyebrow={t('home.promo.eyebrow')}
        title={t('home.promo.title')}
        body={t('home.promo.body')}
        ctaLabel={t('home.promo.cta')}
        ctaTo="/developers"
        ctaNewTab
        icon={Code2}
        gradient="linear-gradient(135deg, #7c3aed, #4338ca)"
        languages={['PHP', 'Node.js', '.NET', 'Ruby']}
        className="mt-12"
      />

      <AdSlot variant="banner" className="mt-12" />

      <section className="mt-16">
        <h2 className="text-center text-3xl font-semibold" style={{ color: 'var(--text-h)' }}>
          {t('home.howTitle')}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-base" style={{ color: 'var(--text)' }}>
          {t('home.howSubtitle')}
        </p>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {steps.map((step, i) => (
            <div key={i} className="relative rounded-2xl border p-6" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ background: 'var(--accent)' }}
              >
                {i + 1}
              </span>
              <div className="mt-4">
                <ToolIcon icon={STEP_META[i]?.icon ?? Upload} color={STEP_META[i]?.color ?? 'sky'} />
              </div>
              <h3 className="mt-3 text-base font-semibold" style={{ color: 'var(--text-h)' }}>
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section
        className="relative mt-16 overflow-hidden rounded-3xl p-8 shadow-xl sm:p-10"
        style={{ background: 'linear-gradient(135deg, #16141f, #3730a3)', boxShadow: '0 20px 45px -20px rgba(0,0,0,0.35)' }}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full opacity-20" style={{ background: 'rgba(255,255,255,0.6)' }} />

        <div className="relative grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {stats.map((stat, i) => {
            const StatIcon = STAT_ICONS[i] ?? Sparkles
            return (
            <div key={i} className="flex flex-col items-center px-4 py-6 text-center first:pt-0 sm:py-0">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl" style={{ background: 'rgba(255,255,255,0.15)' }}>
                <StatIcon className="h-6 w-6 text-white" strokeWidth={1.75} />
              </div>
              <p className="mt-3 text-2xl font-bold text-white">{stat.label}</p>
              <p className="mt-1 text-sm text-white/80">{stat.body}</p>
            </div>
            )
          })}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-center text-3xl font-semibold" style={{ color: 'var(--text-h)' }}>
          {t('home.faqTitle')}
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-base" style={{ color: 'var(--text)' }}>
          {t('home.faqSubtitle')}
        </p>
        <div className="mt-8">
          <Faq items={faqItems} />
        </div>
      </section>
    </div>
  )
}
