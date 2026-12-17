import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore'
import { POSITION_STEP } from './ordering'
import { DEFAULT_COLUMNS, LIMITS, type Column, type Task } from './types'

// Firestore allows at most 500 writes per batch.
const MAX_BATCH_WRITES = 500

const userDoc = (db: Firestore, uid: string) => doc(db, 'users', uid)
const columnsCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'columns')
const tasksCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'tasks')

const clean = (value: string, max: number) => value.trim().slice(0, max)

/** Creates the default columns the first time a user opens their board. */
export async function ensureBoard(db: Firestore, uid: string): Promise<void> {
  await runTransaction(db, async (tx) => {
    const profile = await tx.get(userDoc(db, uid))
    if (profile.exists()) return

    tx.set(userDoc(db, uid), { createdAt: serverTimestamp() })
    DEFAULT_COLUMNS.forEach((title, index) => {
      tx.set(doc(columnsCol(db, uid)), {
        title,
        position: (index + 1) * POSITION_STEP,
        createdAt: serverTimestamp(),
      })
    })
  })
}

export function subscribeToColumns(
  db: Firestore,
  uid: string,
  onData: (columns: Column[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    columnsCol(db, uid),
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          title: String(d.get('title') ?? ''),
          position: Number(d.get('position') ?? 0),
        })),
      )
    },
    onError,
  )
}

export function subscribeToTasks(
  db: Firestore,
  uid: string,
  onData: (tasks: Task[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    tasksCol(db, uid),
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          title: String(d.get('title') ?? ''),
          description: String(d.get('description') ?? ''),
          columnId: String(d.get('columnId') ?? ''),
          position: Number(d.get('position') ?? 0),
        })),
      )
    },
    onError,
  )
}

export async function createColumn(db: Firestore, uid: string, title: string, position: number) {
  await addDoc(columnsCol(db, uid), {
    title: clean(title, LIMITS.columnTitle),
    position,
    createdAt: serverTimestamp(),
  })
}

export async function updateColumn(
  db: Firestore,
  uid: string,
  columnId: string,
  changes: Partial<Pick<Column, 'title' | 'position'>>,
) {
  await updateDoc(doc(columnsCol(db, uid), columnId), {
    ...(changes.title !== undefined && { title: clean(changes.title, LIMITS.columnTitle) }),
    ...(changes.position !== undefined && { position: changes.position }),
  })
}

/** Deletes a column together with every task inside it. */
export async function deleteColumn(db: Firestore, uid: string, columnId: string) {
  const tasks = await getDocs(query(tasksCol(db, uid), where('columnId', '==', columnId)))
  const refs = [...tasks.docs.map((d) => d.ref), doc(columnsCol(db, uid), columnId)]

  for (let i = 0; i < refs.length; i += MAX_BATCH_WRITES) {
    const batch = writeBatch(db)
    refs.slice(i, i + MAX_BATCH_WRITES).forEach((ref) => batch.delete(ref))
    await batch.commit()
  }
}

export async function createTask(
  db: Firestore,
  uid: string,
  input: Pick<Task, 'title' | 'description' | 'columnId' | 'position'>,
) {
  await addDoc(tasksCol(db, uid), {
    title: clean(input.title, LIMITS.taskTitle),
    description: clean(input.description, LIMITS.taskDescription),
    columnId: input.columnId,
    position: input.position,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateTask(
  db: Firestore,
  uid: string,
  taskId: string,
  changes: Partial<Pick<Task, 'title' | 'description' | 'columnId' | 'position'>>,
) {
  await updateDoc(doc(tasksCol(db, uid), taskId), {
    ...(changes.title !== undefined && { title: clean(changes.title, LIMITS.taskTitle) }),
    ...(changes.description !== undefined && {
      description: clean(changes.description, LIMITS.taskDescription),
    }),
    ...(changes.columnId !== undefined && { columnId: changes.columnId }),
    ...(changes.position !== undefined && { position: changes.position }),
    updatedAt: serverTimestamp(),
  })
}

export async function deleteTask(db: Firestore, uid: string, taskId: string) {
  await deleteDoc(doc(tasksCol(db, uid), taskId))
}

/** Rewrites evenly spaced positions for a list that has become too dense. */
export async function rebalanceTasks(db: Firestore, uid: string, orderedTaskIds: readonly string[]) {
  for (let i = 0; i < orderedTaskIds.length; i += MAX_BATCH_WRITES) {
    const batch = writeBatch(db)
    orderedTaskIds.slice(i, i + MAX_BATCH_WRITES).forEach((id, offset) => {
      batch.update(doc(tasksCol(db, uid), id), {
        position: (i + offset + 1) * POSITION_STEP,
        updatedAt: serverTimestamp(),
      })
    })
    await batch.commit()
  }
}
