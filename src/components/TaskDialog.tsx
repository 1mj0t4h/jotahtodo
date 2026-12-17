import { useState, type FormEvent } from 'react'
import { LIMITS, type Column, type Task } from '../board/types'
import { Modal } from './Modal'

interface TaskDialogProps {
  task: Task
  columns: Column[]
  onSave: (changes: Pick<Task, 'title' | 'description'>) => void
  onMove: (columnId: string) => void
  onDelete: () => void
  onClose: () => void
}

export function TaskDialog({ task, columns, onSave, onMove, onDelete, onClose }: TaskDialogProps) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    onSave({ title, description })
    onClose()
  }

  return (
    <Modal title="Editar tarea" onClose={onClose}>
      <form className="task-form" onSubmit={submit}>
        <label className="label" htmlFor="task-title">
          Título
        </label>
        <input
          id="task-title"
          className="field field--title"
          value={title}
          maxLength={LIMITS.taskTitle}
          onChange={(event) => setTitle(event.target.value)}
          required
          autoFocus
        />

        <label className="label" htmlFor="task-column">
          Columna
        </label>
        <select
          id="task-column"
          className="field"
          value={task.columnId}
          onChange={(event) => onMove(event.target.value)}
        >
          {columns.map((column) => (
            <option key={column.id} value={column.id}>
              {column.title}
            </option>
          ))}
        </select>

        <label className="label" htmlFor="task-description">
          Descripción
        </label>
        <textarea
          id="task-description"
          className="field"
          rows={6}
          value={description}
          maxLength={LIMITS.taskDescription}
          placeholder="Añade más detalles…"
          onChange={(event) => setDescription(event.target.value)}
        />
        <p className="hint">
          {description.length}/{LIMITS.taskDescription}
        </p>

        <div className="modal__actions modal__actions--split">
          <button type="button" className="btn btn--danger-ghost" onClick={onDelete}>
            Eliminar
          </button>
          <div className="modal__actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn--primary" disabled={!title.trim()}>
              Guardar
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
