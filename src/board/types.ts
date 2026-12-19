export interface Column {
  id: string
  title: string
  position: number
}

export const LABEL_COLORS = [
  'green',
  'yellow',
  'orange',
  'red',
  'purple',
  'blue',
  'sky',
  'lime',
  'pink',
  'gray',
] as const

export type LabelColor = (typeof LABEL_COLORS)[number]

export const LABEL_COLOR_NAMES: Record<LabelColor, string> = {
  green: 'Verde',
  yellow: 'Amarillo',
  orange: 'Naranja',
  red: 'Rojo',
  purple: 'Morado',
  blue: 'Azul',
  sky: 'Celeste',
  lime: 'Lima',
  pink: 'Rosa',
  gray: 'Gris',
}

export interface Label {
  id: string
  name: string
  color: LabelColor
}

export interface ChecklistItem {
  id: string
  text: string
  done: boolean
}

export interface Task {
  id: string
  title: string
  description: string
  columnId: string
  position: number
  labelIds: string[]
  /** Due date as `YYYY-MM-DD`, or null when the task has none. */
  dueDate: string | null
  /** Card background color, or null for the default card. */
  color: LabelColor | null
  /** Sub-tasks shown as a checklist inside the card. */
  checklist: ChecklistItem[]
}

/** Editable fields of a task, used by the create/edit dialog. */
export type TaskDraft = Pick<Task, 'title' | 'description' | 'columnId' | 'labelIds' | 'dueDate' | 'color' | 'checklist'>

export const LIMITS = {
  columnTitle: 60,
  taskTitle: 200,
  taskDescription: 2000,
  labelName: 30,
  labelsPerTask: 10,
  checklistItems: 50,
  checklistText: 200,
} as const

export const DEFAULT_COLUMNS = ['Por hacer', 'En progreso', 'Hecho'] as const

export const isLabelColor = (value: unknown): value is LabelColor =>
  typeof value === 'string' && (LABEL_COLORS as readonly string[]).includes(value)

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const isDateString = (value: unknown): value is string =>
  typeof value === 'string' && DATE_PATTERN.test(value)
