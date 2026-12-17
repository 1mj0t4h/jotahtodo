import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { LIMITS, type Column, type Label, type Task } from '../board/types'
import { TaskCard } from './TaskCard'

interface BoardColumnProps {
  column: Column
  tasks: Task[]
  labelsById: Map<string, Label>
  isFirst: boolean
  isLast: boolean
  onRename: (title: string) => void
  onMove: (direction: -1 | 1) => void
  onDelete: () => void
  onAddTask: () => void
  onOpenTask: (task: Task) => void
}

/** Prefix that tells column drags apart from task drags (and from the column drop areas). */
export const COLUMN_DRAG_PREFIX = 'column:'

export function BoardColumn({
  column,
  tasks,
  labelsById,
  isFirst,
  isLast,
  onRename,
  onMove,
  onDelete,
  onAddTask,
  onOpenTask,
}: BoardColumnProps) {
  const [editing, setEditing] = useState(false)
  const { setNodeRef, isOver } = useDroppable({ id: column.id, data: { type: 'column' } })
  const sortable = useSortable({
    id: `${COLUMN_DRAG_PREFIX}${column.id}`,
    data: { type: 'column-sortable' },
    disabled: editing,
  })
  const [menuOpen, setMenuOpen] = useState(false)

  const commitTitle = (value: string) => {
    setEditing(false)
    if (value.trim() && value.trim() !== column.title) onRename(value)
  }

  return (
    <section
      ref={sortable.setNodeRef}
      style={{ transform: CSS.Translate.toString(sortable.transform), transition: sortable.transition }}
      className={`column${isOver ? ' column--over' : ''}${sortable.isDragging ? ' column--dragging' : ''}`}
      aria-label={column.title}
    >
      {/* The whole header drags with the pointer; the grip is the keyboard handle. */}
      <header
        className="column__header"
        onPointerDown={(event) => sortable.listeners?.onPointerDown?.(event)}
      >
        <button
          type="button"
          className="icon-btn column__grip"
          aria-label={`Mover columna ${column.title}`}
          title="Arrastra para mover la columna"
          {...sortable.attributes}
          onKeyDown={(event) => sortable.listeners?.onKeyDown?.(event)}
        >
          <svg width="12" height="16" viewBox="0 0 12 16" aria-hidden="true">
            {[3, 8, 13].flatMap((y) => [
              <circle key={`a${y}`} cx="3.5" cy={y} r="1.4" fill="currentColor" />,
              <circle key={`b${y}`} cx="8.5" cy={y} r="1.4" fill="currentColor" />,
            ])}
          </svg>
        </button>
        {editing ? (
          <input
            className="field field--column-title"
            defaultValue={column.title}
            maxLength={LIMITS.columnTitle}
            aria-label="Nombre de la columna"
            autoFocus
            onFocus={(event) => event.target.select()}
            onBlur={(event) => commitTitle(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commitTitle(event.currentTarget.value)
              if (event.key === 'Escape') setEditing(false)
            }}
          />
        ) : (
          <h2 className="column__title">
            <button type="button" onClick={() => setEditing(true)} title="Renombrar columna">
              {column.title}
            </button>
          </h2>
        )}
        <span className="column__count" aria-label={`${tasks.length} tareas`}>
          {tasks.length}
        </span>
        <div className="menu">
          <button
            type="button"
            className="icon-btn"
            aria-label={`Opciones de ${column.title}`}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="3" cy="8" r="1.5" fill="currentColor" />
              <circle cx="8" cy="8" r="1.5" fill="currentColor" />
              <circle cx="13" cy="8" r="1.5" fill="currentColor" />
            </svg>
          </button>
          {menuOpen && (
            <ul className="menu__list" role="menu" onMouseLeave={() => setMenuOpen(false)}>
              <MenuItem label="Renombrar" onSelect={() => setEditing(true)} close={setMenuOpen} />
              {!isFirst && <MenuItem label="Mover a la izquierda" onSelect={() => onMove(-1)} close={setMenuOpen} />}
              {!isLast && <MenuItem label="Mover a la derecha" onSelect={() => onMove(1)} close={setMenuOpen} />}
              <MenuItem label="Eliminar columna" danger onSelect={onDelete} close={setMenuOpen} />
            </ul>
          )}
        </div>
      </header>

      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul ref={setNodeRef} className="column__list">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} labelsById={labelsById} onOpen={onOpenTask} />
          ))}
        </ul>
      </SortableContext>

      <button type="button" className="composer__trigger" onClick={onAddTask}>
        <span aria-hidden="true">+</span> Añadir tarea
      </button>
    </section>
  )
}

function MenuItem({
  label,
  danger = false,
  onSelect,
  close,
}: {
  label: string
  danger?: boolean
  onSelect: () => void
  close: (open: boolean) => void
}) {
  return (
    <li role="none">
      <button
        type="button"
        role="menuitem"
        className={`menu__item${danger ? ' menu__item--danger' : ''}`}
        onClick={() => {
          close(false)
          onSelect()
        }}
      >
        {label}
      </button>
    </li>
  )
}
