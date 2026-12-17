import { describe, expect, it } from 'vitest'
import {
  POSITION_STEP,
  byPosition,
  needsRebalance,
  positionAtEnd,
  positionBetween,
  positionForIndex,
} from './ordering'

describe('positionBetween', () => {
  it('starts at the base step for an empty list', () => {
    expect(positionBetween(undefined, undefined)).toBe(POSITION_STEP)
  })

  it('places before the first item', () => {
    expect(positionBetween(undefined, 1024)).toBe(512)
  })

  it('places after the last item', () => {
    expect(positionBetween(2048, undefined)).toBe(2048 + POSITION_STEP)
  })

  it('places between two items', () => {
    expect(positionBetween(1024, 2048)).toBe(1536)
  })
})

describe('positionAtEnd', () => {
  it('handles empty lists', () => {
    expect(positionAtEnd([])).toBe(POSITION_STEP)
  })

  it('appends after the highest position', () => {
    expect(positionAtEnd([3072, 1024, 2048])).toBe(3072 + POSITION_STEP)
  })
})

describe('positionForIndex', () => {
  const positions: Record<string, number> = { a: 1024, b: 2048, c: 3072, moved: 9999 }
  const positionOf = (id: string) => positions[id]

  it('moves an item to the top', () => {
    expect(positionForIndex(['moved', 'a', 'b', 'c'], 0, positionOf)).toBe(512)
  })

  it('moves an item between two others', () => {
    expect(positionForIndex(['a', 'moved', 'b', 'c'], 1, positionOf)).toBe(1536)
  })

  it('moves an item to the bottom', () => {
    expect(positionForIndex(['a', 'b', 'c', 'moved'], 3, positionOf)).toBe(3072 + POSITION_STEP)
  })

  it('moves an item into an empty list', () => {
    expect(positionForIndex(['moved'], 0, positionOf)).toBe(POSITION_STEP)
  })
})

describe('needsRebalance', () => {
  it('is false for well spaced positions', () => {
    expect(needsRebalance([1024, 2048, 3072])).toBe(false)
  })

  it('is true when two positions collide', () => {
    expect(needsRebalance([1, 1 + 1e-9, 5])).toBe(true)
  })
})

describe('byPosition', () => {
  it('sorts ascending', () => {
    const items = [{ position: 3 }, { position: 1 }, { position: 2 }]
    expect(items.sort(byPosition).map((i) => i.position)).toEqual([1, 2, 3])
  })
})
