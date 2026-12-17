import { useState } from 'react'
import {
  LABEL_COLORS,
  LABEL_COLOR_NAMES,
  LIMITS,
  type Label,
  type LabelColor,
} from '../board/types'

interface LabelPickerProps {
  labels: Label[]
  selectedIds: string[]
  onToggle: (labelId: string) => void
  onCreate: (name: string, color: LabelColor) => void
  onUpdate: (labelId: string, changes: Pick<Label, 'name' | 'color'>) => void
  onDelete: (labelId: string) => void
  onClose: () => void
}

type View = { mode: 'list' } | { mode: 'create' } | { mode: 'edit'; label: Label }

/** Popover to apply, create, edit and delete labels. */
export function LabelPicker({
  labels,
  selectedIds,
  onToggle,
  onCreate,
  onUpdate,
  onDelete,
  onClose,
}: LabelPickerProps) {
  const [view, setView] = useState<View>({ mode: 'list' })
  const [filter, setFilter] = useState('')

  if (view.mode !== 'list') {
    const editing = view.mode === 'edit' ? view.label : null
    return (
      <div className="popover" role="dialog" aria-label={editing ? 'Editar etiqueta' : 'Crear etiqueta'}>
        <LabelForm
          key={editing?.id ?? 'new'}
          initial={editing}
          onBack={() => setView({ mode: 'list' })}
          onSubmit={(name, color) => {
            if (editing) onUpdate(editing.id, { name, color })
            else onCreate(name, color)
            setView({ mode: 'list' })
          }}
          onDelete={
            editing
              ? () => {
                  onDelete(editing.id)
                  setView({ mode: 'list' })
                }
              : undefined
          }
        />
      </div>
    )
  }

  const visible = labels.filter((l) => l.name.toLowerCase().includes(filter.trim().toLowerCase()))
  const limitReached = selectedIds.length >= LIMITS.labelsPerTask

  return (
    <div className="popover" role="dialog" aria-label="Etiquetas">
      <div className="popover__header">
        <span className="popover__title">Etiquetas</span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Cerrar etiquetas">
          ✕
        </button>
      </div>
      {labels.length > 5 && (
        <input
          className="field"
          placeholder="Buscar etiquetas…"
          aria-label="Buscar etiquetas"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        />
      )}
      <ul className="label-list">
        {visible.map((label) => {
          const checked = selectedIds.includes(label.id)
          return (
            <li key={label.id} className="label-list__item">
              <label className="label-list__choice">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!checked && limitReached}
                  onChange={() => onToggle(label.id)}
                />
                <span className={`chip chip--${label.color} chip--wide`}>{label.name}</span>
              </label>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Editar etiqueta ${label.name}`}
                onClick={() => setView({ mode: 'edit', label })}
              >
                <PencilIcon />
              </button>
            </li>
          )
        })}
        {labels.length === 0 && <li className="hint hint--left">Todavía no tienes etiquetas.</li>}
      </ul>
      <button type="button" className="btn btn--secondary btn--block" onClick={() => setView({ mode: 'create' })}>
        Crear una etiqueta nueva
      </button>
    </div>
  )
}

function LabelForm({
  initial,
  onBack,
  onSubmit,
  onDelete,
}: {
  initial: Label | null
  onBack: () => void
  onSubmit: (name: string, color: LabelColor) => void
  onDelete?: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [color, setColor] = useState<LabelColor>(initial?.color ?? 'green')

  // Rendered inside the task form, so this is not a <form> of its own.
  const submit = () => {
    if (name.trim()) onSubmit(name, color)
  }

  return (
    <div>
      <div className="popover__header">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Volver">
          ‹
        </button>
        <span className="popover__title">{initial ? 'Editar etiqueta' : 'Crear etiqueta'}</span>
        <span className="icon-btn" aria-hidden="true" />
      </div>

      <div className="label-preview">
        <span className={`chip chip--${color} chip--wide`}>{name.trim() || 'Vista previa'}</span>
      </div>

      <label className="label" htmlFor="label-name">
        Nombre
      </label>
      <input
        id="label-name"
        className="field"
        value={name}
        maxLength={LIMITS.labelName}
        placeholder="Ej.: Urgente"
        autoFocus
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            submit()
          }
        }}
      />

      <span className="label">Color</span>
      <div className="swatches" role="radiogroup" aria-label="Color">
        {LABEL_COLORS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={color === option}
            aria-label={LABEL_COLOR_NAMES[option]}
            title={LABEL_COLOR_NAMES[option]}
            className={`swatch chip--${option}${color === option ? ' swatch--active' : ''}`}
            onClick={() => setColor(option)}
          />
        ))}
      </div>

      <div className="modal__actions modal__actions--split">
        {onDelete ? (
          <button type="button" className="btn btn--danger-ghost" onClick={onDelete}>
            Eliminar
          </button>
        ) : (
          <span />
        )}
        <button type="button" className="btn btn--primary" disabled={!name.trim()} onClick={submit}>
          {initial ? 'Guardar' : 'Crear'}
        </button>
      </div>
    </div>
  )
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path
        d="M11.3 1.7a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4L5.6 13.4 2 14l.6-3.6z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}
