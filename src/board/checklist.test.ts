import { describe, expect, it } from 'vitest'
import { checklistProgress, cleanChecklist } from './checklist'

describe('cleanChecklist', () => {
  it('keeps valid items and drops malformed ones', () => {
    expect(
      cleanChecklist([
        { id: 'a', text: '  Comprar dominio ', done: true },
        { id: 'a', text: 'duplicado', done: false },
        { id: 'b', text: '   ', done: false },
        { id: 'c', text: 'Configurar DNS', done: 'yes' },
        null,
        'texto',
      ]),
    ).toEqual([
      { id: 'a', text: 'Comprar dominio', done: true },
      { id: 'c', text: 'Configurar DNS', done: false },
    ])
  })

  it('returns an empty list for anything that is not an array', () => {
    expect(cleanChecklist(undefined)).toEqual([])
    expect(cleanChecklist({})).toEqual([])
  })

  it('caps the number of items', () => {
    const many = Array.from({ length: 80 }, (_, i) => ({ id: `i${i}`, text: `t${i}`, done: false }))
    expect(cleanChecklist(many)).toHaveLength(50)
  })
})

describe('checklistProgress', () => {
  it('counts done items and rounds the percentage', () => {
    expect(
      checklistProgress([
        { id: 'a', text: 'a', done: true },
        { id: 'b', text: 'b', done: false },
        { id: 'c', text: 'c', done: false },
      ]),
    ).toEqual({ done: 1, total: 3, percent: 33 })
    expect(checklistProgress([])).toEqual({ done: 0, total: 0, percent: 0 })
  })
})
