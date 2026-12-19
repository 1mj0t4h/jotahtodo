import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { checklistProgress } from '../board/checklist'
import { dueStatus, formatDueDate } from '../board/dates'
import type { Label, Task } from '../board/types'

interface TaskCardProps {
  task: Task
  labelsById: Map<string, Label>
  onOpen: (task: Task) => void
}

export function TaskCard({ task, labelsById, onOpen }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task' },
  })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card${task.color ? ` card--${task.color}` : ''}${isDragging ? ' card--placeholder' : ''}`}
      {...attributes}
      {...listeners}
      aria-roledescription="tarjeta arrastrable"
      onClick={() => onOpen(task)}
      onKeyDown={(event) => {
        listeners?.onKeyDown?.(event)
        if (event.key === 'Enter' && !event.defaultPrevented) onOpen(task)
      }}
    >
      <TaskCardContent task={task} labelsById={labelsById} />
    </li>
  )
}

const DUE_LABELS = {
  overdue: 'Fecha estimada pasada',
  today: 'Estimada para hoy',
  soon: 'Estimada pronto',
  later: 'Fecha estimada',
} as const

export function TaskCardContent({ task, labelsById }: { task: Task; labelsById: Map<string, Label> }) {
  const labels = task.labelIds.flatMap((id) => labelsById.get(id) ?? [])
  const status = task.dueDate ? dueStatus(task.dueDate) : null
  const progress = checklistProgress(task.checklist)

  return (
    <>
      {labels.length > 0 && (
        <span className="card__labels">
          {labels.map((label) => (
            <span key={label.id} className={`chip chip--${label.color}`}>
              {label.name}
            </span>
          ))}
        </span>
      )}
      <span className="card__title">{task.title}</span>
      {(task.dueDate || task.description || progress.total > 0) && (
        <span className="card__meta">
          {task.dueDate && status && (
            <span className={`due due--${status}`} title={DUE_LABELS[status]}>
              <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M8 4.5V8l2.4 1.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className="sr-only">{DUE_LABELS[status]}:</span>
              {formatDueDate(task.dueDate)}
            </span>
          )}
          {progress.total > 0 && (
            <span
              className={`checks${progress.done === progress.total ? ' checks--done' : ''}`}
              title={`${progress.done} de ${progress.total} subtareas completadas (${progress.percent}%)`}
            >
              <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden="true">
                <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M4.8 8.2l2.2 2.2 4.3-4.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">Subtareas completadas:</span>
              {progress.done}/{progress.total}
              <span className="checks__percent">· {progress.percent}%</span>
            </span>
          )}
          {task.description && (
            <span className="card__icon" title="Tiene descripción">
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 3h12v1.5H2zM2 7h12v1.5H2zM2 11h8v1.5H2z" fill="currentColor" />
              </svg>
              <span className="sr-only">Tiene descripción</span>
            </span>
          )}
        </span>
      )}
    </>
  )
}

export function TaskCardOverlay({ task, labelsById }: { task: Task; labelsById: Map<string, Label> }) {
  return (
    <div className={`card card--overlay${task.color ? ` card--${task.color}` : ''}`}>
      <TaskCardContent task={task} labelsById={labelsById} />
    </div>
  )
}
