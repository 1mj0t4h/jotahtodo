import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

const ALICE = 'alice'
const BOB = 'bob'
const COLUMN = 'column-1'

let env: RulesTestEnvironment

const asUser = (uid: string) => env.authenticatedContext(uid).firestore() as unknown as Firestore
const asGuest = () => env.unauthenticatedContext().firestore() as unknown as Firestore

const newColumn = (title = 'Por hacer') => ({ title, position: 1024, createdAt: serverTimestamp() })
const newTask = (overrides: Record<string, unknown> = {}) => ({
  title: 'Escribir README',
  description: '',
  columnId: COLUMN,
  position: 1024,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  ...overrides,
})

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-jotahtodo',
    firestore: { rules: readFileSync(resolve(__dirname, '../firestore.rules'), 'utf8') },
  })
})

afterAll(async () => {
  await env?.cleanup()
})

beforeEach(async () => {
  await env.clearFirestore()
  await setDoc(doc(asUser(ALICE), 'users', ALICE, 'columns', COLUMN), newColumn())
  await setDoc(doc(asUser(ALICE), 'users', ALICE, 'tasks', 'task-1'), newTask())
})

describe('access control', () => {
  it('lets the owner read their board', async () => {
    const db = asUser(ALICE)
    await assertSucceeds(getDocs(collection(db, 'users', ALICE, 'columns')))
    await assertSucceeds(getDocs(collection(db, 'users', ALICE, 'tasks')))
  })

  it('blocks signed-out visitors', async () => {
    const db = asGuest()
    await assertFails(getDocs(collection(db, 'users', ALICE, 'tasks')))
    await assertFails(getDoc(doc(db, 'users', ALICE)))
    await assertFails(addDoc(collection(db, 'users', ALICE, 'tasks'), newTask()))
  })

  it('blocks other users from reading or writing', async () => {
    const db = asUser(BOB)
    await assertFails(getDocs(collection(db, 'users', ALICE, 'tasks')))
    await assertFails(getDoc(doc(db, 'users', ALICE, 'tasks', 'task-1')))
    await assertFails(addDoc(collection(db, 'users', ALICE, 'tasks'), newTask()))
    await assertFails(updateDoc(doc(db, 'users', ALICE, 'tasks', 'task-1'), { title: 'hackeado' }))
    await assertFails(deleteDoc(doc(db, 'users', ALICE, 'tasks', 'task-1')))
    await assertFails(deleteDoc(doc(db, 'users', ALICE, 'columns', COLUMN)))
  })

  it('denies paths outside a user board', async () => {
    const db = asUser(ALICE)
    await assertFails(setDoc(doc(db, 'public', 'anything'), { value: 1 }))
    await assertFails(getDocs(collection(db, 'users')))
  })
})

describe('profile document', () => {
  it('can be created once with a server timestamp and nothing else', async () => {
    const db = asUser(ALICE)
    await assertFails(setDoc(doc(db, 'users', ALICE), { createdAt: serverTimestamp(), email: 'a@b.c' }))
    await assertSucceeds(setDoc(doc(db, 'users', ALICE), { createdAt: serverTimestamp() }))
    await assertFails(setDoc(doc(db, 'users', ALICE), { createdAt: serverTimestamp() }))
    await assertFails(deleteDoc(doc(db, 'users', ALICE)))
  })
})

describe('column validation', () => {
  it('accepts a valid column', async () => {
    await assertSucceeds(addDoc(collection(asUser(ALICE), 'users', ALICE, 'columns'), newColumn('Hecho')))
  })

  it('rejects empty, oversized or extra fields', async () => {
    const columns = collection(asUser(ALICE), 'users', ALICE, 'columns')
    await assertFails(addDoc(columns, newColumn('')))
    await assertFails(addDoc(columns, newColumn('x'.repeat(61))))
    await assertFails(addDoc(columns, { ...newColumn(), color: 'red' }))
    await assertFails(addDoc(columns, { ...newColumn(), position: 'first' }))
    await assertFails(addDoc(columns, { ...newColumn(), createdAt: new Date(0) }))
  })

  it('keeps createdAt immutable', async () => {
    const ref = doc(asUser(ALICE), 'users', ALICE, 'columns', COLUMN)
    await assertSucceeds(updateDoc(ref, { title: 'Pendiente' }))
    await assertFails(updateDoc(ref, { createdAt: new Date(0) }))
  })
})

describe('label validation', () => {
  const newLabel = (overrides: Record<string, unknown> = {}) => ({
    name: 'Urgente',
    color: 'red',
    createdAt: serverTimestamp(),
    ...overrides,
  })

  it('lets the owner create, edit and delete labels', async () => {
    const labels = collection(asUser(ALICE), 'users', ALICE, 'labels')
    const ref = await assertSucceeds(addDoc(labels, newLabel()))
    await assertSucceeds(updateDoc(ref, { name: 'ASAP', color: 'orange' }))
    await assertSucceeds(deleteDoc(ref))
  })

  it('rejects invalid labels', async () => {
    const labels = collection(asUser(ALICE), 'users', ALICE, 'labels')
    await assertFails(addDoc(labels, newLabel({ name: '' })))
    await assertFails(addDoc(labels, newLabel({ name: 'x'.repeat(31) })))
    await assertFails(addDoc(labels, newLabel({ color: '#ff0000' })))
    await assertFails(addDoc(labels, newLabel({ extra: true })))
  })

  it('keeps labels private', async () => {
    await setDoc(doc(asUser(ALICE), 'users', ALICE, 'labels', 'l1'), newLabel())
    await assertFails(getDoc(doc(asUser(BOB), 'users', ALICE, 'labels', 'l1')))
    await assertFails(addDoc(collection(asUser(BOB), 'users', ALICE, 'labels'), newLabel()))
    await assertFails(getDocs(collection(asGuest(), 'users', ALICE, 'labels')))
  })
})

describe('task validation', () => {
  it('accepts a valid task', async () => {
    await assertSucceeds(addDoc(collection(asUser(ALICE), 'users', ALICE, 'tasks'), newTask()))
  })

  it('rejects invalid tasks', async () => {
    const tasks = collection(asUser(ALICE), 'users', ALICE, 'tasks')
    await assertFails(addDoc(tasks, newTask({ title: '' })))
    await assertFails(addDoc(tasks, newTask({ title: 'x'.repeat(201) })))
    await assertFails(addDoc(tasks, newTask({ description: 'x'.repeat(2001) })))
    await assertFails(addDoc(tasks, newTask({ columnId: 'does-not-exist' })))
    await assertFails(addDoc(tasks, newTask({ ownerEmail: 'someone@example.com' })))
    await assertFails(addDoc(tasks, newTask({ updatedAt: new Date(0) })))
  })

  it('allows moving and editing with a fresh updatedAt', async () => {
    const db = asUser(ALICE)
    await setDoc(doc(db, 'users', ALICE, 'columns', 'column-2'), newColumn('Hecho'))
    const ref = doc(db, 'users', ALICE, 'tasks', 'task-1')
    await assertSucceeds(
      updateDoc(ref, { columnId: 'column-2', position: 512, updatedAt: serverTimestamp() }),
    )
    await assertFails(updateDoc(ref, { title: 'Sin updatedAt' }))
    await assertFails(updateDoc(ref, { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }))
  })

  it('accepts labels and a due date', async () => {
    const tasks = collection(asUser(ALICE), 'users', ALICE, 'tasks')
    await assertSucceeds(addDoc(tasks, newTask({ labelIds: ['l1', 'l2'], dueDate: '2026-12-24' })))
    await assertSucceeds(addDoc(tasks, newTask({ labelIds: [], dueDate: null })))
  })

  it('accepts a card color from the palette, or none', async () => {
    const tasks = collection(asUser(ALICE), 'users', ALICE, 'tasks')
    await assertSucceeds(addDoc(tasks, newTask({ color: 'purple' })))
    await assertSucceeds(addDoc(tasks, newTask({ color: null })))
    await assertFails(addDoc(tasks, newTask({ color: '#000000' })))
  })

  it('accepts a checklist of up to 50 sub-tasks', async () => {
    const tasks = collection(asUser(ALICE), 'users', ALICE, 'tasks')
    const item = (i: number) => ({ id: `i${i}`, text: `Paso ${i}`, done: i % 2 === 0 })
    await assertSucceeds(addDoc(tasks, newTask({ checklist: [item(1), item(2)] })))
    await assertSucceeds(addDoc(tasks, newTask({ checklist: [] })))
    await assertFails(addDoc(tasks, newTask({ checklist: Array.from({ length: 51 }, (_, i) => item(i)) })))
    await assertFails(addDoc(tasks, newTask({ checklist: 'hecho' })))
  })

  it('rejects invalid labels or due dates', async () => {
    const tasks = collection(asUser(ALICE), 'users', ALICE, 'tasks')
    await assertFails(addDoc(tasks, newTask({ labelIds: 'l1' })))
    await assertFails(addDoc(tasks, newTask({ labelIds: Array.from({ length: 11 }, (_, i) => `l${i}`) })))
    await assertFails(addDoc(tasks, newTask({ dueDate: 'mañana' })))
    await assertFails(addDoc(tasks, newTask({ dueDate: 20261224 })))
  })

  it('still lets old tasks without labels or dates be moved', async () => {
    const ref = doc(asUser(ALICE), 'users', ALICE, 'tasks', 'task-1')
    await assertSucceeds(updateDoc(ref, { position: 4096, updatedAt: serverTimestamp() }))
  })

  it('lets the owner delete tasks', async () => {
    await assertSucceeds(deleteDoc(doc(asUser(ALICE), 'users', ALICE, 'tasks', 'task-1')))
  })
})
