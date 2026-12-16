import { Check, Circle } from 'lucide-react'

export interface PasswordCheck {
  id: string
  label: string
  passed: boolean
}

/** Mirrors the server-side StrongPassword rule so users see what is required before submitting. */
export function passwordChecks(password: string): PasswordCheck[] {
  return [
    { id: 'length', label: 'At least 8 characters', passed: password.length >= 8 },
    { id: 'case', label: 'Upper and lowercase letters', passed: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { id: 'number', label: 'A number', passed: /\d/.test(password) },
    { id: 'symbol', label: 'A symbol, such as ! @ # $', passed: /[^A-Za-z0-9]/.test(password) },
  ]
}

export function isStrongPassword(password: string): boolean {
  return passwordChecks(password).every((c) => c.passed)
}

export function PasswordStrength({ password }: { password: string }) {
  const checks = passwordChecks(password)
  const passedCount = checks.filter((c) => c.passed).length
  const colors = ['#ef4444', '#ef4444', '#f59e0b', '#84cc16', '#10b981']

  return (
    <div className="mt-2.5" aria-live="polite">
      <div className="flex gap-1.5">
        {checks.map((c, i) => (
          <span
            key={c.id}
            className="h-1 flex-1 rounded-full transition-colors"
            style={{ background: password && i < passedCount ? colors[passedCount] : 'var(--border)' }}
          />
        ))}
      </div>
      <ul className="mt-2.5 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
        {checks.map((c) => (
          <li key={c.id} className="flex items-center gap-1.5" style={{ color: c.passed ? '#10b981' : 'var(--text)' }}>
            {c.passed ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-3 w-3 opacity-40" />}
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
