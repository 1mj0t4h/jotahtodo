import { useState, type KeyboardEvent } from 'react'
import { checklistProgress, newChecklistId } from '../board/checklist'
import { LIMITS, type ChecklistItem } from '../board/types'

interface ChecklistEditorProps {
  items: ChecklistItem[]
  onChange: (items: ChecklistItem[]) => void
}

/** Sub-tasks of a task: add, check, rename and remove items. */
export function ChecklistEditor({ items, onChange }: ChecklistEditorProps) {
  const [newText, setNewText] = useState('')
  const { done, total, percent } = checklistProgress(items)
  const full = items.length >= LIMITS.checklistItems

  const add = () => {
    const text = newText.trim()
    if (!text || full) return
    onChange([...items, { id: newChecklistId(), text, done: false }])
    setNewText('')
  }

  const change = (id: string, changes: Partial<ChecklistItem>) =>
    onChange(items.map((item) => (item.id === id ? { ...item, ...changes } : item)))

  const remove = (id: string) => onChange(items.filter((item) => item.id !== id))

  // Enter adds an item instead of submitting the whole task form.
  const onNewKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      add()
    }
  }

  return (
    <div className="checklist">
      {total > 0 && (
        <div className="checklist__progress">
          <span className="checklist__percent">{percent}%</span>
          <div
            className="progress"
            role="progressbar"
            aria-label="Subtareas completadas"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div className={`progress__bar${done === total ? ' progress__bar--done' : ''}`} style={{ width: `${percent}%` }} />
          </div>
          <span className="checklist__count">
            {done}/{total}
          </span>
        </div>
      )}

      {total > 0 && (
        <ul className="checklist__items">
          {items.map((item) => (
            <li key={item.id} className={`checklist__item${item.done ? ' checklist__item--done' : ''}`}>
              <input
                type="checkbox"
                checked={item.done}
                aria-label={`Completar: ${item.text}`}
                onChange={(event) => change(item.id, { done: event.target.checked })}
              />
              <input
                className="checklist__text"
                value={item.text}
                maxLength={LIMITS.checklistText}
                aria-label="Texto de la subtarea"
                onChange={(event) => change(item.id, { text: event.target.value })}
                onBlur={(event) => {
                  if (!event.target.value.trim()) remove(item.id)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') event.preventDefault()
                }}
              />
              <button
                type="button"
                className="icon-btn checklist__remove"
                aria-label={`Eliminar subtarea ${item.text}`}
                title="Eliminar"
                onClick={() => remove(item.id)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="checklist__new">
        <input
          className="field"
          value={newText}
          maxLength={LIMITS.checklistText}
          placeholder={full ? 'Llegaste al máximo de subtareas' : 'Añadir una subtarea…'}
          aria-label="Nueva subtarea"
          disabled={full}
          onChange={(event) => setNewText(event.target.value)}
          onKeyDown={onNewKeyDown}
        />
        <button type="button" className="btn btn--secondary btn--small" onClick={add} disabled={!newText.trim() || full}>
          Añadir
        </button>
      </div>
    </div>
  )
}
