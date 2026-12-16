import { isAxiosError } from 'axios'

/**
 * Turn an upload/API failure into a specific, human message instead of a
 * generic "Upload failed". Server messages (rate limit, validation, quota)
 * are written to be shown to users as-is.
 */
export function apiErrorMessage(err: unknown, fallback: string): string {
  if (!isAxiosError(err)) return fallback

  if (!err.response) {
    return 'We could not reach the server. Check your internet connection and try again.'
  }

  const { status, data } = err.response as { status: number; data?: { message?: string; errors?: Record<string, string[]> } }

  if (status === 429) {
    return data?.message ?? 'You have reached the hourly upload limit. Please try again a little later.'
  }

  if (status === 413) {
    return 'That file is too large. The maximum size is 50 MB per file.'
  }

  if (status === 422) {
    const first = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined
    return friendlyValidation(first ?? data?.message ?? fallback)
  }

  if (status >= 500) {
    return 'Something went wrong on our side. Please try again in a moment.'
  }

  return data?.message ?? fallback
}

/** Rewrite Laravel's technical validation text (e.g. "files.0 must be a file of type: pdf.") for end users. */
function friendlyValidation(message: string): string {
  const typeMatch = message.match(/must be a file of type: ([^.]+)\./i)
  if (typeMatch) {
    const types = typeMatch[1]
      .split(',')
      .map((t) => t.trim().toUpperCase())
      .join(', ')
    return `Unsupported file type. This tool only accepts: ${types}.`
  }
  if (/may not be greater than \d+ kilobytes/i.test(message)) {
    return 'That file is too large. The maximum size is 50 MB per file.'
  }
  if (/must have at least \d+ items/i.test(message)) {
    return 'Please add more files before continuing.'
  }
  return message
}
