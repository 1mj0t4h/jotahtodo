export interface Column {
  id: string
  title: string
  position: number
}

export interface Task {
  id: string
  title: string
  description: string
  columnId: string
  position: number
}

export const LIMITS = {
  columnTitle: 60,
  taskTitle: 200,
  taskDescription: 2000,
} as const

export const DEFAULT_COLUMNS = ['Por hacer', 'En progreso', 'Hecho'] as const
