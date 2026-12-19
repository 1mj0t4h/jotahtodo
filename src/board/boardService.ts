import {
  addDoc,
  arrayRemove,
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
import {
  DEFAULT_COLUMNS,
  LIMITS,
  isDateString,
  isLabelColor,
  type Column,
  type Label,
  type LabelColor,
  type Task,
  type TaskDraft,
} from './types'
import { cleanChecklist } from './checklist'

// Firestore allows at most 500 writes per batch.
const MAX_BATCH_WRITES = 500

const userDoc = (db: Firestore, uid: string) => doc(db, 'users', uid)
const columnsCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'columns')
const tasksCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'tasks')
const labelsCol = (db: Firestore, uid: string) => collection(db, 'users', uid, 'labels')

const clean = (value: string, max: number) => value.trim().slice(0, max)

const cleanLabelIds = (ids: readonly string[]) => [...new Set(ids)].slice(0, LIMITS.labelsPerTask)

const cleanDueDate = (value: string | null) => (isDateString(value) ? value : null)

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
          labelIds: Array.isArray(d.get('labelIds')) ? (d.get('labelIds') as unknown[]).map(String) : [],
          dueDate: isDateString(d.get('dueDate')) ? (d.get('dueDate') as string) : null,
          color: isLabelColor(d.get('color')) ? (d.get('color') as LabelColor) : null,
          checklist: cleanChecklist(d.get('checklist')),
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
  input: TaskDraft & Pick<Task, 'position'>,
) {
  await addDoc(tasksCol(db, uid), {
    title: clean(input.title, LIMITS.taskTitle),
    description: clean(input.description, LIMITS.taskDescription),
    columnId: input.columnId,
    position: input.position,
    labelIds: cleanLabelIds(input.labelIds),
    dueDate: cleanDueDate(input.dueDate),
    color: isLabelColor(input.color) ? input.color : null,
    checklist: cleanChecklist(input.checklist),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
}

export async function updateTask(
  db: Firestore,
  uid: string,
  taskId: string,
  changes: Partial<TaskDraft & Pick<Task, 'position'>>,
) {
  await updateDoc(doc(tasksCol(db, uid), taskId), {
    ...(changes.title !== undefined && { title: clean(changes.title, LIMITS.taskTitle) }),
    ...(changes.description !== undefined && {
      description: clean(changes.description, LIMITS.taskDescription),
    }),
    ...(changes.columnId !== undefined && { columnId: changes.columnId }),
    ...(changes.position !== undefined && { position: changes.position }),
    ...(changes.labelIds !== undefined && { labelIds: cleanLabelIds(changes.labelIds) }),
    ...(changes.dueDate !== undefined && { dueDate: cleanDueDate(changes.dueDate) }),
    ...(changes.color !== undefined && { color: isLabelColor(changes.color) ? changes.color : null }),
    ...(changes.checklist !== undefined && { checklist: cleanChecklist(changes.checklist) }),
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

export function subscribeToLabels(
  db: Firestore,
  uid: string,
  onData: (labels: Label[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    labelsCol(db, uid),
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          name: String(d.get('name') ?? ''),
          color: isLabelColor(d.get('color')) ? (d.get('color') as LabelColor) : 'gray',
        })),
      )
    },
    onError,
  )
}

/** Creates a label and returns its id, so it can be applied right away. */
export function createLabel(db: Firestore, uid: string, name: string, color: LabelColor) {
  const ref = doc(labelsCol(db, uid))
  const saved = writeBatch(db)
    .set(ref, { name: clean(name, LIMITS.labelName), color, createdAt: serverTimestamp() })
    .commit()
  return { id: ref.id, saved }
}

export async function updateLabel(
  db: Firestore,
  uid: string,
  labelId: string,
  changes: Partial<Pick<Label, 'name' | 'color'>>,
) {
  await updateDoc(doc(labelsCol(db, uid), labelId), {
    ...(changes.name !== undefined && { name: clean(changes.name, LIMITS.labelName) }),
    ...(changes.color !== undefined && { color: changes.color }),
  })
}

/** Deletes a label and removes it from every task that uses it. */
export async function deleteLabel(db: Firestore, uid: string, labelId: string) {
  const tasks = await getDocs(query(tasksCol(db, uid), where('labelIds', 'array-contains', labelId)))
  const writes = tasks.docs.map((d) => d.ref)

  for (let i = 0; i < writes.length; i += MAX_BATCH_WRITES - 1) {
    const batch = writeBatch(db)
    writes.slice(i, i + MAX_BATCH_WRITES - 1).forEach((ref) =>
      batch.update(ref, { labelIds: arrayRemove(labelId), updatedAt: serverTimestamp() }),
    )
    await batch.commit()
  }
  await deleteDoc(doc(labelsCol(db, uid), labelId))
}
