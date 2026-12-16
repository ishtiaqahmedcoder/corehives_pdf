import { useEffect, useRef, useState } from 'react'
import { isAxiosError } from 'axios'
import { getJobStatus, type PdfJob } from '@/lib/api'

const POLL_INTERVAL_MS = 1200
const MAX_CONSECUTIVE_ERRORS = 5
/** Give up on a job that is still pending/processing after this long. */
const MAX_WAIT_MS = 6 * 60 * 1000

function failedJob(id: string, message: string, expired = false): PdfJob {
  return {
    id,
    tool_type: '',
    status: 'failed',
    progress: 0,
    error_message: message,
    download_url: null,
    expires_at: null,
    expired,
  }
}

export function useJobStatus(jobId: string | null) {
  const [job, setJob] = useState<PdfJob | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!jobId) {
      setJob(null)
      return
    }

    let cancelled = false
    let consecutiveErrors = 0
    const startedAt = Date.now()
    const id = jobId

    async function poll() {
      try {
        const data = await getJobStatus(id)
        if (cancelled) return
        consecutiveErrors = 0

        if ((data.status as string) === 'expired') {
          setJob(failedJob(id, data.error_message ?? 'This file has expired. Please run the tool again.', true))
          return
        }

        setJob(data)

        if (data.status === 'pending' || data.status === 'processing') {
          if (Date.now() - startedAt > MAX_WAIT_MS) {
            setJob(failedJob(id, 'This is taking much longer than expected. Please try again, or try a smaller file.'))
            return
          }
          timerRef.current = setTimeout(poll, POLL_INTERVAL_MS)
        }
      } catch (err) {
        if (cancelled) return

        if (isAxiosError(err) && err.response?.status === 404) {
          setJob(failedJob(id, 'This file has expired or could not be found. Please run the tool again.', true))
          return
        }

        consecutiveErrors += 1
        if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) {
          setJob(failedJob(id, 'We lost connection to the server. Please check your internet and try again.'))
          return
        }
        timerRef.current = setTimeout(poll, POLL_INTERVAL_MS * 2)
      }
    }

    poll()

    return () => {
      cancelled = true
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [jobId])

  return job
}
