import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { Task } from '../board/types'

interface TaskCardProps {
  task: Task
  onOpen: (task: Task) => void
}

export function TaskCard({ task, onOpen }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task' },
  })

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card${isDragging ? ' card--placeholder' : ''}`}
      {...attributes}
      {...listeners}
      aria-roledescription="tarjeta arrastrable"
      onClick={() => onOpen(task)}
      onKeyDown={(event) => {
        listeners?.onKeyDown?.(event)
        if (event.key === 'Enter' && !event.defaultPrevented) onOpen(task)
      }}
    >
      <TaskCardContent task={task} />
    </li>
  )
}

export function TaskCardContent({ task }: { task: Pick<Task, 'title' | 'description'> }) {
  return (
    <>
      <span className="card__title">{task.title}</span>
      {task.description && (
        <span className="card__meta" title="Tiene descripción">
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 3h12v1.5H2zM2 7h12v1.5H2zM2 11h8v1.5H2z" fill="currentColor" />
          </svg>
          <span className="sr-only">Tiene descripción</span>
        </span>
      )}
    </>
  )
}

export function TaskCardOverlay({ task }: { task: Task }) {
  return (
    <div className="card card--overlay">
      <TaskCardContent task={task} />
    </div>
  )
}
