export type DueStatus = 'overdue' | 'today' | 'soon' | 'later'

/** Today's date in the user's local time zone, as `YYYY-MM-DD`. */
export function todayString(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function daysBetween(from: string, to: string): number {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000)
}

export function dueStatus(dueDate: string, today = todayString()): DueStatus {
  const days = daysBetween(today, dueDate)
  if (days < 0) return 'overdue'
  if (days === 0) return 'today'
  if (days <= 2) return 'soon'
  return 'later'
}

/** Short, human date such as "17 dic" (adds the year when it isn't the current one). */
export function formatDueDate(dueDate: string, today = todayString()): string {
  const [y, m, d] = dueDate.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const sameYear = today.slice(0, 4) === dueDate.slice(0, 4)
  return new Intl.DateTimeFormat('es', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
    .format(date)
    .replace('.', '')
}
