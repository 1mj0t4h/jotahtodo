import { useCallback, useEffect, useMemo, useState } from 'react'
import { db } from '../lib/firebase'
import * as service from './boardService'
import { byPosition, positionAtEnd } from './ordering'
import type { Column, Task } from './types'

export interface BoardState {
  status: 'loading' | 'ready' | 'error'
  columns: Column[]
  tasksByColumn: Record<string, Task[]>
  error: string | null
  dismissError: () => void
  addColumn: (title: string) => void
  renameColumn: (columnId: string, title: string) => void
  moveColumn: (columnId: string, direction: -1 | 1) => void
  removeColumn: (columnId: string) => void
  addTask: (columnId: string, title: string, description?: string) => void
  editTask: (taskId: string, changes: Partial<Pick<Task, 'title' | 'description'>>) => void
  placeTask: (taskId: string, columnId: string, position: number) => void
  removeTask: (taskId: string) => void
  rebalance: (orderedTaskIds: readonly string[]) => void
}

const SAVE_ERROR = 'No se pudo guardar el último cambio. Revisa tu conexión e inténtalo de nuevo.'

export function useBoard(uid: string): BoardState {
  const [columns, setColumns] = useState<Column[] | null>(null)
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!db) return
    const firestore = db
    let unsubscribeColumns: (() => void) | undefined
    let unsubscribeTasks: (() => void) | undefined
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
      })

    return () => {
      active = false
      unsubscribeColumns?.()
      unsubscribeTasks?.()
    }
  }, [uid])

  const sortedColumns = useMemo(() => (columns ?? []).slice().sort(byPosition), [columns])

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

  const removeColumn = useCallback(
    (columnId: string) => {
      if (!db) return
      run(service.deleteColumn(db, uid, columnId))
    },
    [run, uid],
  )

  const addTask = useCallback(
    (columnId: string, title: string, description = '') => {
      if (!db || !title.trim()) return
      const position = positionAtEnd((tasksByColumn[columnId] ?? []).map((t) => t.position))
      run(service.createTask(db, uid, { columnId, title, description, position }))
    },
    [run, tasksByColumn, uid],
  )

  const editTask = useCallback(
    (taskId: string, changes: Partial<Pick<Task, 'title' | 'description'>>) => {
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

  const status = failed ? 'error' : columns === null || tasks === null ? 'loading' : 'ready'

  return {
    status,
    columns: sortedColumns,
    tasksByColumn,
    error,
    dismissError: () => setError(null),
    addColumn,
    renameColumn,
    moveColumn,
    removeColumn,
    addTask,
    editTask,
    placeTask,
    removeTask,
    rebalance,
  }
}
