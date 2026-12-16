import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { Play, Loader2, CheckCircle2, XCircle, Download, UploadCloud, FileCheck2 } from 'lucide-react'
import type { ApiOptionField, ApiToolSchema } from '@/lib/apiToolSchemas'

const testerApi = axios.create({ baseURL: '/api' })

type PollStatus = 'idle' | 'sending' | 'polling' | 'completed' | 'failed' | 'error'

interface RequestError {
  status: number | null
  body: unknown
}

function fieldInputType(type: ApiOptionField['type']) {
  if (type === 'int' || type === 'float') return 'number'
  if (type === 'password') return 'password'
  return 'text'
}

export function ApiTester({ schema, apiKey }: { schema: ApiToolSchema; apiKey: string }) {
  const [files, setFiles] = useState<Record<string, FileList | null>>({})
  const [optionValues, setOptionValues] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = {}
    schema.optionFields.forEach((f) => {
      if (f.default !== undefined) defaults[f.name] = f.default
    })
    return defaults
  })

  const [status, setStatus] = useState<PollStatus>('idle')
  const [jobId, setJobId] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null)
  const [requestError, setRequestError] = useState<RequestError | null>(null)
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => { if (pollRef.current) clearTimeout(pollRef.current) }, [])

  function buildFormData() {
    const formData = new FormData()

    schema.fileFields.forEach((field) => {
      const list = files[field.name]
      if (!list) return
      Array.from(list).forEach((file) => {
        formData.append(field.name, file)
      })
    })

    schema.optionFields.forEach((field) => {
      const value = optionValues[field.name]
      if (value === undefined || value === '') return
      const key = field.topLevel ? field.name : `options[${field.name}]`
      formData.append(key, value)
    })

    return formData
  }

  function pollJob(id: string) {
    setStatus('polling')
    const tick = async () => {
      try {
        const { data } = await testerApi.get(`/v1/jobs/${id}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
        })
        setProgress(data.progress ?? 0)
        if (data.status === 'completed') {
          setStatus('completed')
          setDownloadUrl(data.download_url)
          return
        }
        if (data.status === 'failed') {
          setStatus('failed')
          setRequestError({ status: null, body: data })
          return
        }
        pollRef.current = setTimeout(tick, 1200)
      } catch (err) {
        setStatus('error')
        if (axios.isAxiosError(err)) {
          setRequestError({ status: err.response?.status ?? null, body: err.response?.data ?? err.message })
        }
      }
    }
    tick()
  }

  async function handleSend() {
    setStatus('sending')
    setRequestError(null)
    setDownloadUrl(null)
    setJobId(null)
    try {
      const { data } = await testerApi.post(schema.path, buildFormData(), {
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'multipart/form-data' },
      })
      setJobId(data.job_id)
      pollJob(data.job_id)
    } catch (err) {
      setStatus('error')
      if (axios.isAxiosError(err)) {
        setRequestError({ status: err.response?.status ?? null, body: err.response?.data ?? err.message })
      }
    }
  }

  const missingRequired = [
    ...schema.fileFields.filter((f) => !files[f.name]?.length),
    ...schema.optionFields.filter((f) => f.required && !optionValues[f.name]),
  ]
  const canSend = apiKey.trim().length > 0 && missingRequired.length === 0 && status !== 'sending' && status !== 'polling'

  const curl = buildCurlPreview(schema, apiKey, files, optionValues)

  return (
    <div className="rounded-xl border p-4" style={{ borderColor: 'var(--border)', background: 'var(--bg-soft)' }}>
      <div className="flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full" style={{ background: '#22c55e' }} />
        <h4 className="text-sm font-semibold" style={{ color: 'var(--text-h)' }}>
          Try it
        </h4>
      </div>

      <div className="mt-3 space-y-3">
        {schema.fileFields.map((field) => {
          const selected = files[field.name] ? Array.from(files[field.name]!) : []
          const inputId = `${schema.slug}-${field.name}`
          return (
            <div key={field.name}>
              <label className="mb-1 block text-sm font-semibold" style={{ color: 'var(--text-h)' }}>
                {field.label} <span className="font-normal opacity-60">({field.hint})</span>
              </label>
              <label
                htmlFor={inputId}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-dashed px-3 py-2.5 text-sm transition-colors hover:bg-[var(--surface)]"
                style={{ borderColor: selected.length ? 'var(--accent)' : 'var(--border)', background: 'var(--bg-soft)' }}
              >
                {selected.length ? (
                  <FileCheck2 className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                ) : (
                  <UploadCloud className="h-4 w-4 shrink-0" style={{ color: 'var(--text)', opacity: 0.6 }} />
                )}
                <span className="min-w-0 flex-1 truncate" style={{ color: selected.length ? 'var(--text-h)' : 'var(--text)' }}>
                  {selected.length ? selected.map((f) => f.name).join(', ') : `Choose ${field.multiple ? 'one or more files' : 'a file'}…`}
                </span>
                <span
                  className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold"
                  style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
                >
                  Browse
                </span>
              </label>
              <input
                id={inputId}
                type="file"
                accept={field.accept}
                multiple={field.multiple}
                onChange={(e) => setFiles((prev) => ({ ...prev, [field.name]: e.target.files }))}
                className="hidden"
              />
            </div>
          )
        })}

        {schema.optionFields.map((field) => (
          <div key={field.name}>
            <label className="mb-1 block text-sm font-semibold" style={{ color: 'var(--text-h)' }}>
              {field.label} {field.required ? <span style={{ color: 'var(--accent)' }}>*</span> : <span className="font-normal opacity-60">(optional)</span>}
            </label>
            {field.type === 'select' ? (
              <select
                value={optionValues[field.name] ?? ''}
                onChange={(e) => setOptionValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                className="w-full rounded-lg border px-2.5 py-1.5 text-sm outline-none"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-h)' }}
              >
                <option value="">Select…</option>
                {field.choices?.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            ) : field.type === 'json' ? (
              <textarea
                value={optionValues[field.name] ?? ''}
                onChange={(e) => setOptionValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                placeholder={field.placeholder}
                rows={2}
                className="w-full rounded-lg border px-2.5 py-1.5 font-mono text-[13px] outline-none"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-h)' }}
              />
            ) : (
              <input
                type={fieldInputType(field.type)}
                value={optionValues[field.name] ?? ''}
                onChange={(e) => setOptionValues((prev) => ({ ...prev, [field.name]: e.target.value }))}
                placeholder={field.placeholder}
                className="w-full rounded-lg border px-2.5 py-1.5 text-sm outline-none"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-h)' }}
              />
            )}
            <p className="mt-1 text-[13px]" style={{ color: 'var(--text)' }}>
              {field.description}
            </p>
          </div>
        ))}

        {schema.fileFields.length === 0 && schema.optionFields.length === 0 && (
          <p className="text-sm" style={{ color: 'var(--text)' }}>
            This endpoint takes no other fields beyond the file itself.
          </p>
        )}
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-medium" style={{ color: 'var(--text-h)', opacity: 0.75 }}>
          Equivalent curl request
          {apiKey.trim() && <span className="ml-2 text-xs font-normal opacity-60">(key hidden for safety)</span>}
        </summary>
        <pre
          className="mt-2 overflow-x-auto rounded-lg border p-3 font-mono text-[13px] leading-relaxed"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
        >
          <code>{curl}</code>
        </pre>
      </details>

      <button
        type="button"
        onClick={handleSend}
        disabled={!canSend}
        title={apiKey.trim().length === 0 ? 'Enter your API key above first' : undefined}
        className="mt-3 flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white disabled:opacity-40"
        style={{ background: 'var(--accent)' }}
      >
        {status === 'sending' || status === 'polling' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
        {status === 'sending' ? 'Sending…' : status === 'polling' ? `Processing… ${progress}%` : 'Send request'}
      </button>

      {jobId && (status === 'polling' || status === 'sending') && (
        <p className="mt-2 text-xs" style={{ color: 'var(--text)' }}>
          job_id: <code className="font-mono">{jobId}</code>
        </p>
      )}

      {status === 'completed' && downloadUrl && (
        <a
          href={downloadUrl}
          className="mt-3 flex w-fit items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium"
          style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
        >
          <CheckCircle2 className="h-4 w-4" />
          <Download className="h-4 w-4" />
          Download result
        </a>
      )}

      {(status === 'failed' || status === 'error') && requestError && (
        <div className="mt-3 rounded-xl border p-3" style={{ borderColor: '#ef4444' }}>
          <p className="flex items-center gap-2 text-sm font-medium text-red-500">
            <XCircle className="h-4 w-4" />
            {requestError.status ? `Request failed (${requestError.status})` : 'Job failed'}
          </p>
          <pre className="mt-2 overflow-x-auto font-mono text-xs" style={{ color: 'var(--text)' }}>
            <code>{JSON.stringify(requestError.body, null, 2)}</code>
          </pre>
        </div>
      )}
    </div>
  )
}

/** Never print the full secret in a snippet people may screenshot or paste into tickets. */
function maskKey(apiKey: string): string {
  const key = apiKey.trim()
  if (!key) return 'pdfh_live_xxxxxxxxxxxxxxxxxxxxxxxx'
  return `${key.slice(0, 14)}${'•'.repeat(12)}`
}

function buildCurlPreview(
  schema: ApiToolSchema,
  apiKey: string,
  files: Record<string, FileList | null>,
  optionValues: Record<string, string>,
) {
  const lines = [`curl -X POST https://corehives.com/api${schema.path} \\`, `  -H "Authorization: Bearer ${maskKey(apiKey)}" \\`]

  schema.fileFields.forEach((field) => {
    const list = files[field.name]
    if (list && list.length > 0) {
      Array.from(list).forEach((f) => lines.push(`  -F "${field.name}=@${f.name}" \\`))
    } else {
      lines.push(`  -F "${field.name}=@example.${field.accept.split(',')[0].replace('.', '')}" \\`)
    }
  })

  schema.optionFields.forEach((field) => {
    const value = optionValues[field.name] ?? field.placeholder ?? ''
    if (!value) return
    const key = field.topLevel ? field.name : `options[${field.name}]`
    lines.push(`  -F "${key}=${value}" \\`)
  })

  const last = lines[lines.length - 1]
  lines[lines.length - 1] = last.endsWith('\\') ? last.slice(0, -2) : last

  return lines.join('\n')
}
