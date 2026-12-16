import { useTranslation } from 'react-i18next'
import { SimpleToolPage } from '@/components/SimpleToolPage'

export function SplitPdf() {
  const { t } = useTranslation()
  return (
    <SimpleToolPage
      tool="split"
      title={t('tools.split.label')}
      description={t('tools.split.description')}
      submitLabel={t('tools.split.label')}
      optionsForm={(options, setOptions) => (
        <label className="block text-left text-sm">
          <span className="font-medium" style={{ color: 'var(--text-h)' }}>
            {t('common.splitRangeLabel', 'Custom page ranges (optional)')}
          </span>
          <input
            type="text"
            value={options.pages ?? ''}
            onChange={(e) => setOptions({ ...options, pages: e.target.value })}
            placeholder={t('common.splitRangePlaceholder', 'e.g. 1-3, 5, 7-9')}
            className="mt-1.5 w-full rounded-lg border px-3 py-2 text-sm outline-none"
            style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)', color: 'var(--text-h)' }}
          />
          <span className="mt-1 block text-xs opacity-60">
            {t(
              'common.splitRangeHelper',
              'Each comma-separated part becomes its own PDF in the ZIP. Leave empty to split every page into a separate file.',
            )}
          </span>
        </label>
      )}
    />
  )
}
