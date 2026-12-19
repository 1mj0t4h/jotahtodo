import { useState, type FormEvent } from 'react'
import { dueStatus, formatDueDate } from '../board/dates'
import {
  LABEL_COLORS,
  LABEL_COLOR_NAMES,
  LIMITS,
  type Column,
  type Label,
  type LabelColor,
  type TaskDraft,
} from '../board/types'
import { ChecklistEditor } from './ChecklistEditor'
import { LabelPicker } from './LabelPicker'
import { Modal } from './Modal'

interface TaskDialogProps {
  mode: 'create' | 'edit'
  initial: TaskDraft
  columns: Column[]
  labels: Label[]
  onSave: (draft: TaskDraft) => void
  onDelete?: () => void
  onClose: () => void
  onCreateLabel: (name: string, color: LabelColor) => string | null
  onUpdateLabel: (labelId: string, changes: Pick<Label, 'name' | 'color'>) => void
  onDeleteLabel: (labelId: string) => void
}

export function TaskDialog({
  mode,
  initial,
  columns,
  labels,
  onSave,
  onDelete,
  onClose,
  onCreateLabel,
  onUpdateLabel,
  onDeleteLabel,
}: TaskDialogProps) {
  const [draft, setDraft] = useState<TaskDraft>(initial)
  const [pickerOpen, setPickerOpen] = useState(false)

  const update = (changes: Partial<TaskDraft>) => setDraft((current) => ({ ...current, ...changes }))

  const labelsById = new Map(labels.map((l) => [l.id, l]))
  const appliedLabels = draft.labelIds.flatMap((id) => labelsById.get(id) ?? [])

  const toggleLabel = (labelId: string) =>
    update({
      labelIds: draft.labelIds.includes(labelId)
        ? draft.labelIds.filter((id) => id !== labelId)
        : [...draft.labelIds, labelId].slice(0, LIMITS.labelsPerTask),
    })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!draft.title.trim()) return
    // Drop ids of labels that were deleted while the dialog was open.
    onSave({
      ...draft,
      labelIds: draft.labelIds.filter((id) => labelsById.has(id)),
      checklist: draft.checklist.filter((item) => item.text.trim()),
    })
    onClose()
  }

  const title = mode === 'create' ? 'Nueva tarea' : 'Editar tarea'

  return (
    <Modal title={title} onClose={onClose}>
      <form className="task-form" onSubmit={submit}>
        <div className="task-form__header">
          <h2 className="modal__title">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>

        <label className="label" htmlFor="task-title">
          Título
        </label>
        <input
          id="task-title"
          className="field field--title"
          value={draft.title}
          maxLength={LIMITS.taskTitle}
          placeholder="¿Qué hay que hacer?"
          onChange={(event) => update({ title: event.target.value })}
          required
          autoFocus
        />

        <div className="task-form__grid">
          <div>
            <label className="label" htmlFor="task-column">
              Columna
            </label>
            <select
              id="task-column"
              className="field"
              value={draft.columnId}
              onChange={(event) => update({ columnId: event.target.value })}
            >
              {columns.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="task-due">
              Fecha estimada
            </label>
            <div className="date-field">
              <input
                id="task-due"
                type="date"
                className="field"
                value={draft.dueDate ?? ''}
                onChange={(event) => update({ dueDate: event.target.value || null })}
              />
              {draft.dueDate && (
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Quitar fecha"
                  title="Quitar fecha"
                  onClick={() => update({ dueDate: null })}
                >
                  ✕
                </button>
              )}
            </div>
            {draft.dueDate && (
              <p className="hint hint--left">
                <span className={`due due--${dueStatus(draft.dueDate)}`}>{describeDue(draft.dueDate)}</span>
              </p>
            )}
          </div>
        </div>

        <span className="label">Etiquetas</span>
        <div className="task-form__labels">
          {appliedLabels.map((label) => (
            <button
              key={label.id}
              type="button"
              className={`chip chip--${label.color} chip--removable`}
              title="Quitar etiqueta"
              onClick={() => toggleLabel(label.id)}
            >
              {label.name}
              <span aria-hidden="true">✕</span>
              <span className="sr-only">(quitar)</span>
            </button>
          ))}
          <div className="popover-anchor">
            <button
              type="button"
              className="btn btn--secondary btn--small"
              aria-expanded={pickerOpen}
              onClick={() => setPickerOpen((open) => !open)}
            >
              + Etiqueta
            </button>
            {pickerOpen && (
              <LabelPicker
                labels={labels}
                selectedIds={draft.labelIds}
                onToggle={toggleLabel}
                onCreate={(name, color) => {
                  const id = onCreateLabel(name, color)
                  if (id && draft.labelIds.length < LIMITS.labelsPerTask) {
                    update({ labelIds: [...draft.labelIds, id] })
                  }
                }}
                onUpdate={onUpdateLabel}
                onDelete={(labelId) => {
                  onDeleteLabel(labelId)
                  update({ labelIds: draft.labelIds.filter((id) => id !== labelId) })
                }}
                onClose={() => setPickerOpen(false)}
              />
            )}
          </div>
        </div>

        <span className="label">Color de la tarjeta</span>
        <div className="card-colors" role="radiogroup" aria-label="Color de la tarjeta">
          <button
            type="button"
            role="radio"
            aria-checked={draft.color === null}
            className={`card-color card-color--none${draft.color === null ? ' card-color--active' : ''}`}
            onClick={() => update({ color: null })}
          >
            Ninguno
          </button>
          {LABEL_COLORS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={draft.color === option}
              aria-label={LABEL_COLOR_NAMES[option]}
              title={LABEL_COLOR_NAMES[option]}
              className={`card-color card--${option}${draft.color === option ? ' card-color--active' : ''}`}
              onClick={() => update({ color: option })}
            />
          ))}
        </div>

        <label className="label" htmlFor="task-description">
          Descripción
        </label>
        <textarea
          id="task-description"
          className="field"
          rows={6}
          value={draft.description}
          maxLength={LIMITS.taskDescription}
          placeholder="Añade más detalles…"
          onChange={(event) => update({ description: event.target.value })}
        />
        <p className="hint">
          {draft.description.length}/{LIMITS.taskDescription}
        </p>

        <span className="label">Subtareas</span>
        <ChecklistEditor items={draft.checklist} onChange={(checklist) => update({ checklist })} />

        <div className="modal__actions modal__actions--split">
          {onDelete ? (
            <button type="button" className="btn btn--danger-ghost" onClick={onDelete}>
              Eliminar
            </button>
          ) : (
            <span />
          )}
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primary" disabled={!draft.title.trim()}>
              {mode === 'create' ? 'Crear tarea' : 'Guardar'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

function describeDue(dueDate: string): string {
  const label = formatDueDate(dueDate)
  switch (dueStatus(dueDate)) {
    case 'overdue':
      return `Fecha estimada pasada (${label})`
    case 'today':
      return 'Estimada para hoy'
    case 'soon':
      return `Estimada pronto (${label})`
    default:
      return `Estimada para el ${label}`
  }
}
