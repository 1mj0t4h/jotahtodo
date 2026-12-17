import { useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type UniqueIdentifier,
} from '@dnd-kit/core'
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { needsRebalance, positionAtEnd, positionForIndex } from '../board/ordering'
import { LIMITS, type Task, type TaskDraft } from '../board/types'
import type { BoardState } from '../board/useBoard'
import { BoardColumn } from './BoardColumn'
import { ConfirmDialog } from './ConfirmDialog'
import { InlineComposer } from './InlineComposer'
import { TaskCardOverlay } from './TaskCard'
import { TaskDialog } from './TaskDialog'

type Layout = Record<string, string[]>

const toLayout = (tasksByColumn: Record<string, Task[]>): Layout =>
  Object.fromEntries(Object.entries(tasksByColumn).map(([id, list]) => [id, list.map((t) => t.id)]))

export function Board({ board }: { board: BoardState }) {
  const { columns, tasksByColumn, labels } = board

  const labelsById = useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels])

  const tasksById = useMemo(() => {
    const map = new Map<string, Task>()
    for (const list of Object.values(tasksByColumn)) for (const task of list) map.set(task.id, task)
    return map
  }, [tasksByColumn])

  // While dragging, the layout is kept locally so cards can move between
  // columns smoothly; it is written to Firestore once the card is dropped.
  const [dragLayout, setDragLayout] = useState<Layout | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [openTaskId, setOpenTaskId] = useState<string | null>(null)
  const [newTaskColumnId, setNewTaskColumnId] = useState<string | null>(null)
  const [columnToDelete, setColumnToDelete] = useState<string | null>(null)

  const layout = dragLayout ?? toLayout(tasksByColumn)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const findColumn = (id: UniqueIdentifier, current: Layout): string | undefined => {
    const key = String(id)
    if (key in current) return key
    return Object.keys(current).find((columnId) => current[columnId].includes(key))
  }

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(String(active.id))
    setDragLayout(toLayout(tasksByColumn))
  }

  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    setDragLayout((current) => {
      if (!current) return current
      const from = findColumn(active.id, current)
      const to = findColumn(over.id, current)
      if (!from || !to || from === to) return current

      const activeKey = String(active.id)
      const target = current[to]
      const overIndex = target.indexOf(String(over.id))
      const insertAt = overIndex >= 0 ? overIndex : target.length

      return {
        ...current,
        [from]: current[from].filter((id) => id !== activeKey),
        [to]: [...target.slice(0, insertAt), activeKey, ...target.slice(insertAt)],
      }
    })
  }

  const finishDrag = () => {
    setActiveId(null)
    setDragLayout(null)
  }

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    const current = dragLayout
    const task = tasksById.get(String(active.id))
    if (!over || !current || !task) return finishDrag()

    const columnId = findColumn(active.id, current)
    if (!columnId) return finishDrag()

    let ordered = current[columnId]
    const from = ordered.indexOf(task.id)
    const overIndex = ordered.indexOf(String(over.id))
    if (overIndex >= 0 && overIndex !== from) ordered = arrayMove(ordered, from, overIndex)

    const index = ordered.indexOf(task.id)
    const original = tasksByColumn[task.columnId]?.map((t) => t.id) ?? []
    const unchanged = columnId === task.columnId && original.indexOf(task.id) === index
    if (!unchanged) {
      const positionOf = (id: string) => tasksById.get(id)?.position ?? 0
      const position = positionForIndex(ordered, index, positionOf)
      board.placeTask(task.id, columnId, position)

      const positions = ordered.map((id) => (id === task.id ? position : positionOf(id)))
      if (needsRebalance(positions)) board.rebalance(ordered)
    }
    finishDrag()
  }

  const labelHandlers = {
    columns,
    labels,
    onCreateLabel: board.addLabel,
    onUpdateLabel: board.editLabel,
    onDeleteLabel: board.removeLabel,
  }

  const activeTask = activeId ? tasksById.get(activeId) : undefined
  const openTask = openTaskId ? tasksById.get(openTaskId) : undefined
  const deletingColumn = columns.find((c) => c.id === columnToDelete)

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={finishDrag}
      >
        <div className="board">
          {columns.map((column, index) => (
            <BoardColumn
              key={column.id}
              column={column}
              tasks={(layout[column.id] ?? []).flatMap((id) => tasksById.get(id) ?? [])}
              labelsById={labelsById}
              isFirst={index === 0}
              isLast={index === columns.length - 1}
              onRename={(title) => board.renameColumn(column.id, title)}
              onMove={(direction) => board.moveColumn(column.id, direction)}
              onDelete={() => setColumnToDelete(column.id)}
              onAddTask={() => setNewTaskColumnId(column.id)}
              onOpenTask={(task) => setOpenTaskId(task.id)}
            />
          ))}

          <div className="column column--new">
            <InlineComposer
              triggerLabel="Añadir columna"
              placeholder="Nombre de la columna"
              submitLabel="Añadir columna"
              maxLength={LIMITS.columnTitle}
              onSubmit={board.addColumn}
            />
          </div>
        </div>

        <DragOverlay>
          {activeTask ? <TaskCardOverlay task={activeTask} labelsById={labelsById} /> : null}
        </DragOverlay>
      </DndContext>

      {newTaskColumnId && columns.some((c) => c.id === newTaskColumnId) && (
        <TaskDialog
          mode="create"
          initial={emptyDraft(newTaskColumnId)}
          {...labelHandlers}
          onClose={() => setNewTaskColumnId(null)}
          onSave={board.addTask}
        />
      )}

      {openTask && (
        <TaskDialog
          key={openTask.id}
          mode="edit"
          initial={toDraft(openTask)}
          {...labelHandlers}
          onClose={() => setOpenTaskId(null)}
          onSave={(draft) => {
            const { columnId, ...fields } = draft
            board.editTask(openTask.id, fields)
            if (columnId !== openTask.columnId) {
              const positions = (tasksByColumn[columnId] ?? []).map((t) => t.position)
              board.placeTask(openTask.id, columnId, positionAtEnd(positions))
            }
          }}
          onDelete={() => {
            board.removeTask(openTask.id)
            setOpenTaskId(null)
          }}
        />
      )}

      {deletingColumn && (
        <ConfirmDialog
          title="Eliminar columna"
          message={deleteColumnMessage(deletingColumn.title, tasksByColumn[deletingColumn.id]?.length ?? 0)}
          confirmLabel="Eliminar"
          onCancel={() => setColumnToDelete(null)}
          onConfirm={() => {
            board.removeColumn(deletingColumn.id)
            setColumnToDelete(null)
          }}
        />
      )}
    </>
  )
}

function deleteColumnMessage(title: string, taskCount: number): string {
  const tasks =
    taskCount === 0 ? '' : taskCount === 1 ? ' junto con su tarea' : ` junto con sus ${taskCount} tareas`
  return `Se eliminará «${title}»${tasks}. Esta acción no se puede deshacer.`
}

const emptyDraft = (columnId: string): TaskDraft => ({
  title: '',
  description: '',
  columnId,
  labelIds: [],
  dueDate: null,
})

const toDraft = ({ title, description, columnId, labelIds, dueDate }: Task): TaskDraft => ({
  title,
  description,
  columnId,
  labelIds,
  dueDate,
})
