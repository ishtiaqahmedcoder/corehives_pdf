import { useCallback, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

interface FileDropzoneProps {
  files: File[]
  onFilesChange: (files: File[]) => void
  accept?: Record<string, string[]>
  multiple?: boolean
}

type DropKind = 'pdf' | 'image' | 'file'

function kindOf(accept: Record<string, string[]>): DropKind {
  const mimes = Object.keys(accept)
  if (mimes.length > 0 && mimes.every((m) => m.startsWith('image/'))) return 'image'
  if (mimes.length === 1 && mimes[0] === 'application/pdf') return 'pdf'
  return 'file'
}

function acceptedLabel(accept: Record<string, string[]>): string {
  return Array.from(new Set(Object.values(accept).flat()))
    .map((ext) => ext.replace('.', '').toUpperCase())
    .join(', ')
}

export function FileDropzone({
  files,
  onFilesChange,
  accept = { 'application/pdf': ['.pdf'] },
  multiple = true,
}: FileDropzoneProps) {
  const { t } = useTranslation()
  const [rejection, setRejection] = useState<string | null>(null)
  const kind = kindOf(accept)

  const onDrop = useCallback(
    (accepted: File[], rejected: FileRejection[]) => {
      if (rejected.length > 0) {
        const first = rejected[0]
        const tooBig = first.errors.some((e) => e.code === 'too-many-files')
        setRejection(
          tooBig
            ? t('common.tooManyFiles', 'Please add one file at a time for this tool.')
            : t('common.unsupportedFile', {
                defaultValue: '"{{name}}" is not a supported file type. This tool accepts: {{types}}.',
                name: first.file.name,
                types: acceptedLabel(accept),
              }),
        )
      } else {
        setRejection(null)
      }
      if (accepted.length > 0) {
        onFilesChange(multiple ? [...files, ...accepted] : accepted)
      }
    },
    [files, multiple, onFilesChange, accept, t],
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    multiple,
  })

  const dragText =
    kind === 'image'
      ? t('common.dragDropImages', 'Drag & drop images, or click to browse')
      : kind === 'pdf'
        ? t('common.dragDrop')
        : t('common.dragDropFiles', 'Drag & drop files, or click to browse')
  const dropText =
    kind === 'image'
      ? t('common.dropHereImages', 'Drop your images here')
      : kind === 'pdf'
        ? t('common.dropHere')
        : t('common.dropHereFiles', 'Drop your files here')

  function removeFile(index: number) {
    onFilesChange(files.filter((_, i) => i !== index))
  }

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        style={{
          borderColor: isDragActive ? 'var(--accent)' : 'var(--border)',
          backgroundColor: isDragActive ? 'var(--accent-soft)' : 'var(--bg-soft)',
          transition: 'border-color 150ms, background-color 150ms',
        }}
        className="cursor-pointer rounded-2xl border-2 border-dashed px-6 py-14 text-center"
      >
        <input {...getInputProps()} />
        <motion.div
          animate={{ y: isDragActive ? -4 : 0, scale: isDragActive ? 1.05 : 1 }}
          className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full"
          style={{ background: 'var(--accent-soft)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-7"
            style={{ color: 'var(--accent)' }}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0L7 9m5-5l5 5" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3" />
          </svg>
        </motion.div>
        <p className="font-medium" style={{ color: 'var(--text-h)' }}>
          {isDragActive ? dropText : dragText}
        </p>
        <p className="mt-1 text-sm" style={{ color: 'var(--text)' }}>
          {t('common.privacyNote')}
        </p>
      </div>

      {rejection && (
        <p role="alert" className="mt-3 text-left text-sm text-red-500">
          {rejection}
        </p>
      )}

      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((file, i) => (
            <motion.li
              key={`${file.name}-${i}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between rounded-xl border px-4 py-2.5"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  {i + 1}
                </span>
                <span className="truncate text-sm" style={{ color: 'var(--text-h)' }}>
                  {file.name}
                </span>
                <span className="shrink-0 text-xs opacity-60">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
              <button
                type="button"
                onClick={() => removeFile(i)}
                className="shrink-0 rounded-full px-2 py-1 text-xs opacity-60 hover:opacity-100"
                aria-label={t('common.removeFile', { name: file.name })}
              >
                ✕
              </button>
            </motion.li>
          ))}
        </ul>
      )}
    </div>
  )
}
