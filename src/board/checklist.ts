import { LIMITS, type ChecklistItem } from './types'

/** Turns untrusted data (e.g. a Firestore field) into a valid checklist. */
export function cleanChecklist(value: unknown): ChecklistItem[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const items: ChecklistItem[] = []
  for (const raw of value) {
    if (items.length >= LIMITS.checklistItems) break
    if (typeof raw !== 'object' || raw === null) continue
    const { id, text, done } = raw as Record<string, unknown>
    if (typeof id !== 'string' || !id || seen.has(id) || typeof text !== 'string') continue
    const trimmed = text.trim().slice(0, LIMITS.checklistText)
    if (!trimmed) continue
    seen.add(id)
    items.push({ id, text: trimmed, done: done === true })
  }
  return items
}

export interface ChecklistProgress {
  done: number
  total: number
  percent: number
}

export function checklistProgress(items: readonly ChecklistItem[]): ChecklistProgress {
  const total = items.length
  const done = items.filter((item) => item.done).length
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 }
}

export const newChecklistId = () => crypto.randomUUID().slice(0, 8)
