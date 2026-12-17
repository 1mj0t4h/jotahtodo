import { useCallback, useEffect, useMemo, useState } from 'react'
import { db } from '../lib/firebase'
import * as service from './boardService'
import { byPosition, positionAtEnd } from './ordering'
import type { Column, Label, LabelColor, Task, TaskDraft } from './types'

export interface BoardState {
  status: 'loading' | 'ready' | 'error'
  columns: Column[]
  tasksByColumn: Record<string, Task[]>
  labels: Label[]
  error: string | null
  dismissError: () => void
  addColumn: (title: string) => void
  renameColumn: (columnId: string, title: string) => void
  moveColumn: (columnId: string, direction: -1 | 1) => void
  placeColumn: (columnId: string, position: number) => void
  removeColumn: (columnId: string) => void
  addTask: (draft: TaskDraft) => void
  editTask: (taskId: string, changes: Partial<TaskDraft>) => void
  placeTask: (taskId: string, columnId: string, position: number) => void
  removeTask: (taskId: string) => void
  rebalance: (orderedTaskIds: readonly string[]) => void
  /** Creates a label and returns its id (or null when it couldn't be created). */
  addLabel: (name: string, color: LabelColor) => string | null
  editLabel: (labelId: string, changes: Partial<Pick<Label, 'name' | 'color'>>) => void
  removeLabel: (labelId: string) => void
}

const SAVE_ERROR = 'No se pudo guardar el último cambio. Revisa tu conexión e inténtalo de nuevo.'

export function useBoard(uid: string): BoardState {
  const [columns, setColumns] = useState<Column[] | null>(null)
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [labels, setLabels] = useState<Label[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!db) return
    const firestore = db
    let unsubscribeColumns: (() => void) | undefined
    let unsubscribeTasks: (() => void) | undefined
    let unsubscribeLabels: (() => void) | undefined
    let active = true

    const onListenError = () => {
      setFailed(true)
      setError('No se pudo cargar tu tablero.')
    }

    service
      .ensureBoard(firestore, uid)
      .catch(() => {
        // The board may still load (e.g. it was created on another device).
      })
      .finally(() => {
        if (!active) return
        unsubscribeColumns = service.subscribeToColumns(firestore, uid, setColumns, onListenError)
        unsubscribeTasks = service.subscribeToTasks(firestore, uid, setTasks, onListenError)
        unsubscribeLabels = service.subscribeToLabels(firestore, uid, setLabels, onListenError)
      })

    return () => {
      active = false
      unsubscribeColumns?.()
      unsubscribeTasks?.()
      unsubscribeLabels?.()
    }
  }, [uid])

  const sortedColumns = useMemo(() => (columns ?? []).slice().sort(byPosition), [columns])

  const sortedLabels = useMemo(
    () => (labels ?? []).slice().sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [labels],
  )

  const tasksByColumn = useMemo(() => {
    const grouped: Record<string, Task[]> = {}
    for (const column of sortedColumns) grouped[column.id] = []
    for (const task of tasks ?? []) grouped[task.columnId]?.push(task)
    for (const list of Object.values(grouped)) list.sort(byPosition)
    return grouped
  }, [sortedColumns, tasks])

  const run = useCallback((operation: Promise<unknown>) => {
    operation.catch(() => setError(SAVE_ERROR))
  }, [])

  const addColumn = useCallback(
    (title: string) => {
      if (!db || !title.trim()) return
      run(service.createColumn(db, uid, title, positionAtEnd(sortedColumns.map((c) => c.position))))
    },
    [run, sortedColumns, uid],
  )

  const renameColumn = useCallback(
    (columnId: string, title: string) => {
      if (!db || !title.trim()) return
      run(service.updateColumn(db, uid, columnId, { title }))
    },
    [run, uid],
  )

  const moveColumn = useCallback(
    (columnId: string, direction: -1 | 1) => {
      if (!db) return
      const index = sortedColumns.findIndex((c) => c.id === columnId)
      const target = index + direction
      if (index < 0 || target < 0 || target >= sortedColumns.length) return
      const current = sortedColumns[index]
      const swapWith = sortedColumns[target]
      run(service.updateColumn(db, uid, current.id, { position: swapWith.position }))
      run(service.updateColumn(db, uid, swapWith.id, { position: current.position }))
    },
    [run, sortedColumns, uid],
  )

  const placeColumn = useCallback(
    (columnId: string, position: number) => {
      if (!db) return
      run(service.updateColumn(db, uid, columnId, { position }))
    },
    [run, uid],
  )

  const removeColumn = useCallback(
    (columnId: string) => {
      if (!db) return
      run(service.deleteColumn(db, uid, columnId))
    },
    [run, uid],
  )

  const addTask = useCallback(
    (draft: TaskDraft) => {
      if (!db || !draft.title.trim()) return
      const position = positionAtEnd((tasksByColumn[draft.columnId] ?? []).map((t) => t.position))
      run(service.createTask(db, uid, { ...draft, position }))
    },
    [run, tasksByColumn, uid],
  )

  const editTask = useCallback(
    (taskId: string, changes: Partial<TaskDraft>) => {
      if (!db) return
      if (changes.title !== undefined && !changes.title.trim()) return
      run(service.updateTask(db, uid, taskId, changes))
    },
    [run, uid],
  )

  const placeTask = useCallback(
    (taskId: string, columnId: string, position: number) => {
      if (!db) return
      run(service.updateTask(db, uid, taskId, { columnId, position }))
    },
    [run, uid],
  )

  const removeTask = useCallback(
    (taskId: string) => {
      if (!db) return
      run(service.deleteTask(db, uid, taskId))
    },
    [run, uid],
  )

  const rebalance = useCallback(
    (orderedTaskIds: readonly string[]) => {
      if (!db) return
      run(service.rebalanceTasks(db, uid, orderedTaskIds))
    },
    [run, uid],
  )

  const addLabel = useCallback(
    (name: string, color: LabelColor) => {
      if (!db || !name.trim()) return null
      const { id, saved } = service.createLabel(db, uid, name, color)
      run(saved)
      return id
    },
    [run, uid],
  )

  const editLabel = useCallback(
    (labelId: string, changes: Partial<Pick<Label, 'name' | 'color'>>) => {
      if (!db) return
      if (changes.name !== undefined && !changes.name.trim()) return
      run(service.updateLabel(db, uid, labelId, changes))
    },
    [run, uid],
  )

  const removeLabel = useCallback(
    (labelId: string) => {
      if (!db) return
      run(service.deleteLabel(db, uid, labelId))
    },
    [run, uid],
  )

  const loaded = columns !== null && tasks !== null && labels !== null
  const status = failed ? 'error' : loaded ? 'ready' : 'loading'

  return {
    status,
    columns: sortedColumns,
    tasksByColumn,
    labels: sortedLabels,
    error,
    dismissError: () => setError(null),
    addColumn,
    renameColumn,
    moveColumn,
    placeColumn,
    removeColumn,
    addTask,
    editTask,
    placeTask,
    removeTask,
    rebalance,
    addLabel,
    editLabel,
    removeLabel,
  }
}
