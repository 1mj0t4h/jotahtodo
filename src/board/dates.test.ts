import { describe, expect, it } from 'vitest'
import { dueStatus, formatDueDate, todayString } from './dates'

describe('todayString', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(todayString(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('dueStatus', () => {
  const today = '2026-12-17'

  it('detects overdue dates', () => {
    expect(dueStatus('2026-12-16', today)).toBe('overdue')
  })

  it('detects today', () => {
    expect(dueStatus('2026-12-17', today)).toBe('today')
  })

  it('detects dates in the next two days', () => {
    expect(dueStatus('2026-12-19', today)).toBe('soon')
  })

  it('treats later dates as later, across years', () => {
    expect(dueStatus('2027-01-10', today)).toBe('later')
  })
})

describe('formatDueDate', () => {
  it('omits the year for the current year', () => {
    expect(formatDueDate('2026-12-24', '2026-12-17')).toMatch(/^24 dic/)
  })

  it('includes the year for other years', () => {
    expect(formatDueDate('2027-01-02', '2026-12-17')).toMatch(/2027/)
  })
})
