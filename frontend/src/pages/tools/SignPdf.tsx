import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, PenLine, Type, ImageUp } from 'lucide-react'
import { FileDropzone } from '@/components/FileDropzone'
import { ProgressTracker } from '@/components/ProgressTracker'
import { AdSlot } from '@/components/AdSlot'
import { SignaturePad, type SignaturePadHandle } from '@/components/SignaturePad'
import { useJobStatus } from '@/hooks/useJobStatus'
import { usePageMeta } from '@/hooks/usePageMeta'
import { uploadSignFiles } from '@/lib/api'
import { apiErrorMessage } from '@/lib/errors'
import { renderPdfPage } from '@/lib/pdfThumbnails'
import {
  TYPED_SIGNATURE_FONTS,
  canvasToBlob,
  imageFileToCanvas,
  renderTypedSignature,
  type TypedFontId,
} from '@/lib/signature'

type SignatureMode = 'draw' | 'type' | 'upload'

const MIN_WIDTH = 0.08
const MAX_WIDTH = 0.6

export function SignPdf() {
  const { t } = useTranslation()
  usePageMeta(t('tools.sign.label'), t('tools.sign.description'))

  const [files, setFiles] = useState<File[]>([])
  const [mode, setMode] = useState<SignatureMode>('draw')
  const [typedText, setTypedText] = useState('')
  const [typedFont, setTypedFont] = useState<TypedFontId>('script')
  const [uploadCanvas, setUploadCanvas] = useState<HTMLCanvasElement | null>(null)
  const [drawnCanvas, setDrawnCanvas] = useState<HTMLCanvasElement | null>(null)

  const [page, setPage] = useState<number | null>(null)
  const [pageImage, setPageImage] = useState<{ dataUrl: string; pageCount: number } | null>(null)
  const [pageAspect, setPageAspect] = useState(0.7071) // width / height
  const [loadingPage, setLoadingPage] = useState(false)

  // Signature placement as 0-1 fractions of the page.
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null)
  const [width, setWidth] = useState(0.25)

  const [jobId, setJobId] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const padRef = useRef<SignaturePadHandle>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null)

  const file = files[0] ?? null
  const job = useJobStatus(jobId)

  const typedCanvas = useMemo(() => (mode === 'type' ? renderTypedSignature(typedText, typedFont) : null), [mode, typedText, typedFont])
  const activeCanvas = mode === 'draw' ? drawnCanvas : mode === 'type' ? typedCanvas : uploadCanvas
  const signatureUrl = useMemo(() => activeCanvas?.toDataURL('image/png') ?? null, [activeCanvas])
  const sigAspect = activeCanvas ? activeCanvas.height / activeCanvas.width : 0.3 // height / width
  // Signature height as a fraction of page height.
  const heightFrac = width * sigAspect * (1 / pageAspect)

  // Load the page preview whenever the file or page changes. Defaults to the last page.
  useEffect(() => {
    if (!file) {
      setPageImage(null)
      setPage(null)
      setPos(null)
      return
    }
    let cancelled = false
    setLoadingPage(true)
    renderPdfPage(file, page ?? 1, 760)
      .then((result) => {
        if (cancelled) return
        setPageImage(result)
        if (page === null) setPage(result.pageCount)
      })
      .catch(() => {
        if (!cancelled) setError(t('common.pdfReadFailed', 'We could not read this PDF. It may be corrupted or password protected.'))
      })
      .finally(() => {
        if (!cancelled) setLoadingPage(false)
      })
    return () => {
      cancelled = true
    }
  }, [file, page, t])

  // Start in the bottom-right corner once there is a signature to place.
  useEffect(() => {
    if (activeCanvas && !pos) setPos({ x: Math.max(0, 1 - width - 0.06), y: Math.max(0, 1 - heightFrac - 0.06) })
  }, [activeCanvas, pos, width, heightFrac])

  function clampPos(x: number, y: number, w = width) {
    const h = w * sigAspect * (1 / pageAspect)
    return { x: Math.min(Math.max(0, x), Math.max(0, 1 - w)), y: Math.min(Math.max(0, y), Math.max(0, 1 - h)) }
  }

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!pos) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y }
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    const stage = stageRef.current
    if (!drag || !stage) return
    const rect = stage.getBoundingClientRect()
    setPos(clampPos(drag.origX + (e.clientX - drag.startX) / rect.width, drag.origY + (e.clientY - drag.startY) / rect.height))
  }

  function onPointerUp() {
    dragRef.current = null
  }

  function changeWidth(next: number) {
    setWidth(next)
    if (pos) setPos(clampPos(pos.x, pos.y, next))
  }

  async function handleUpload(list: FileList | null) {
    const picked = list?.[0]
    if (!picked) return
    try {
      setError(null)
      setUploadCanvas(await imageFileToCanvas(picked))
    } catch {
      setError(t('common.signatureImageFailed', 'We could not read that image. Try a PNG or JPG file.'))
    }
  }

  async function handleSubmit() {
    if (!file) {
      setError(t('common.addAtLeast', { count: 1 }))
      return
    }
    if (!activeCanvas || !pos || !page) {
      setError(
        mode === 'draw'
          ? t('common.drawSignatureFirst')
          : mode === 'type'
            ? t('common.typeSignatureFirst', 'Type your name to create a signature first.')
            : t('common.uploadSignatureFirst', 'Upload a signature image first.'),
      )
      return
    }

    setError(null)
    setSubmitting(true)
    try {
      const blob = await canvasToBlob(activeCanvas)
      if (!blob) throw new Error('empty signature')
      const id = await uploadSignFiles(file, blob, { page, x: pos.x, y: pos.y, width })
      setJobId(id)
    } catch (err) {
      setError(apiErrorMessage(err, t('common.uploadFailed')))
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    setFiles([])
    setTypedText('')
    setUploadCanvas(null)
    setDrawnCanvas(null)
    setPage(null)
    setPageImage(null)
    setPos(null)
    setJobId(null)
    setError(null)
  }

  const tabs: { id: SignatureMode; label: string; icon: typeof PenLine }[] = [
    { id: 'draw', label: t('common.signDraw', 'Draw'), icon: PenLine },
    { id: 'type', label: t('common.signType', 'Type'), icon: Type },
    { id: 'upload', label: t('common.signUpload', 'Upload'), icon: ImageUp },
  ]

  return (
    <div className="mx-auto max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 text-center">
        <h1 className="text-3xl font-semibold" style={{ color: 'var(--text-h)' }}>
          {t('tools.sign.label')}
        </h1>
        <p className="mt-2 opacity-70">{t('tools.sign.description')}</p>
      </motion.div>

      {!jobId && (
        <>
          {!file && <FileDropzone files={files} onFilesChange={setFiles} multiple={false} />}

          {file && (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <span className="truncate" style={{ color: 'var(--text-h)' }}>{file.name}</span>
                <button type="button" onClick={reset} className="ml-3 shrink-0 text-xs opacity-60 hover:opacity-100">
                  {t('common.changeFile', 'Change file')}
                </button>
              </div>

              <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <p className="mb-3 text-left text-sm font-medium" style={{ color: 'var(--text-h)' }}>
                  {t('common.signStep1', '1. Create your signature')}
                </p>
                <div className="mb-4 inline-flex rounded-full border p-1" style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}>
                  {tabs.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMode(id)}
                      className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors"
                      style={mode === id ? { background: 'var(--accent)', color: '#fff' } : { color: 'var(--text-h)' }}
                    >
                      <Icon className="h-4 w-4" />
                      {label}
                    </button>
                  ))}
                </div>

                <div style={{ display: mode === 'draw' ? 'block' : 'none' }}>
                  <SignaturePad
                    ref={padRef}
                    onChange={(has) => {
                      if (!has) setDrawnCanvas(null)
                    }}
                    onStrokeEnd={() => setDrawnCanvas(padRef.current?.toCanvas() ?? null)}
                  />
                </div>

                {mode === 'type' && (
                  <div className="text-left">
                    <input
                      type="text"
                      value={typedText}
                      onChange={(e) => setTypedText(e.target.value)}
                      placeholder={t('common.typeYourName', 'Type your name')}
                      maxLength={40}
                      className="w-full rounded-lg border px-3 py-2.5 text-sm outline-none"
                      style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)', color: 'var(--text-h)' }}
                    />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {TYPED_SIGNATURE_FONTS.map((font) => (
                        <button
                          key={font.id}
                          type="button"
                          onClick={() => setTypedFont(font.id)}
                          className="rounded-lg border px-4 py-2 text-lg"
                          style={{
                            borderColor: typedFont === font.id ? 'var(--accent)' : 'var(--border)',
                            background: typedFont === font.id ? 'var(--accent-soft)' : 'var(--surface)',
                            color: 'var(--text-h)',
                            font: font.css.startsWith('italic') ? `italic 20px ${font.css.replace('italic ', '')}` : `20px ${font.css}`,
                          }}
                        >
                          {typedText.trim() || font.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mode === 'upload' && (
                  <label
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center text-sm"
                    style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)', color: 'var(--text)' }}
                  >
                    <ImageUp className="mb-2 h-6 w-6" style={{ color: 'var(--accent)' }} />
                    {uploadCanvas
                      ? t('common.signatureLoaded', 'Signature loaded. Click to choose a different image.')
                      : t('common.uploadSignatureHint', 'Click to upload a PNG or JPG of your signature')}
                    <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => handleUpload(e.target.files)} />
                  </label>
                )}
              </div>

              <div className="rounded-2xl border p-4" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
                <p className="mb-3 text-left text-sm font-medium" style={{ color: 'var(--text-h)' }}>
                  {t('common.signStep2', '2. Drag your signature where it should go')}
                </p>

                {pageImage && (
                  <div className="mb-3 flex items-center justify-center gap-3 text-sm" style={{ color: 'var(--text-h)' }}>
                    <button
                      type="button"
                      disabled={!page || page <= 1}
                      onClick={() => setPage((p) => Math.max(1, (p ?? 1) - 1))}
                      className="rounded-full border p-1.5 disabled:opacity-30"
                      style={{ borderColor: 'var(--border)' }}
                      aria-label={t('common.previousPage', 'Previous page')}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span>{t('common.pageOf', { defaultValue: 'Page {{page}} of {{count}}', page: page ?? 1, count: pageImage.pageCount })}</span>
                    <button
                      type="button"
                      disabled={!page || page >= pageImage.pageCount}
                      onClick={() => setPage((p) => Math.min(pageImage.pageCount, (p ?? 1) + 1))}
                      className="rounded-full border p-1.5 disabled:opacity-30"
                      style={{ borderColor: 'var(--border)' }}
                      aria-label={t('common.nextPage', 'Next page')}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <div
                  ref={stageRef}
                  className="relative mx-auto w-full max-w-[560px] select-none overflow-hidden rounded-lg border shadow-sm"
                  style={{ borderColor: 'var(--border)', background: '#fff', minHeight: pageImage ? undefined : 240 }}
                >
                  {pageImage && (
                    <img
                      src={pageImage.dataUrl}
                      alt=""
                      draggable={false}
                      className="block w-full"
                      onLoad={(e) => setPageAspect(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
                    />
                  )}
                  {loadingPage && !pageImage && (
                    <span className="absolute inset-0 flex items-center justify-center text-sm opacity-50">{t('common.loadingPreview', 'Loading preview…')}</span>
                  )}

                  {pageImage && signatureUrl && pos && (
                    <div
                      onPointerDown={onPointerDown}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp}
                      onPointerCancel={onPointerUp}
                      className="absolute cursor-grab touch-none rounded border border-dashed active:cursor-grabbing"
                      style={{
                        left: `${pos.x * 100}%`,
                        top: `${pos.y * 100}%`,
                        width: `${width * 100}%`,
                        borderColor: 'var(--accent)',
                        background: 'rgba(124,58,237,0.06)',
                      }}
                    >
                      <img src={signatureUrl} alt="" draggable={false} className="pointer-events-none block w-full" />
                    </div>
                  )}
                </div>

                {!signatureUrl && (
                  <p className="mt-3 text-center text-xs opacity-60">{t('common.signNeedSignature', 'Create your signature above and it will appear on the page.')}</p>
                )}

                {signatureUrl && (
                  <label className="mx-auto mt-4 flex max-w-[560px] items-center gap-3 text-sm" style={{ color: 'var(--text-h)' }}>
                    <span className="shrink-0">{t('common.signSize', 'Size')}</span>
                    <input
                      type="range"
                      min={MIN_WIDTH * 100}
                      max={MAX_WIDTH * 100}
                      value={width * 100}
                      onChange={(e) => changeWidth(Number(e.target.value) / 100)}
                      className="w-full"
                      style={{ accentColor: 'var(--accent)' }}
                    />
                  </label>
                )}
              </div>
            </div>
          )}

          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

          <button
            type="button"
            disabled={!file || !activeCanvas || !pageImage || submitting}
            onClick={handleSubmit}
            className="mt-5 w-full rounded-xl py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: 'var(--accent)' }}
          >
            {submitting ? t('common.uploading') : t('tools.sign.label')}
          </button>
        </>
      )}

      {job && (
        <div className="mt-2">
          <ProgressTracker job={job} />
          {(job.status === 'completed' || job.status === 'failed') && (
            <button
              type="button"
              onClick={reset}
              className="mt-4 w-full rounded-xl border py-2.5 text-sm"
              style={{ borderColor: 'var(--border)' }}
            >
              {t('common.startAnother')}
            </button>
          )}
        </div>
      )}

      <AdSlot className="mt-10" />
    </div>
  )
}
