/**
 * Items are ordered by a numeric `position`. Moving an item only rewrites that
 * item: its new position is placed between its new neighbours.
 */
export const POSITION_STEP = 1024

export function positionBetween(before: number | undefined, after: number | undefined): number {
  if (before === undefined && after === undefined) return POSITION_STEP
  if (before === undefined) return (after as number) / 2
  if (after === undefined) return before + POSITION_STEP
  return (before + after) / 2
}

/** Position for an item appended after every item in `positions`. */
export function positionAtEnd(positions: readonly number[]): number {
  return positions.length === 0 ? POSITION_STEP : Math.max(...positions) + POSITION_STEP
}

/**
 * Position for an item that ends up at `index` in `orderedIds`, given the
 * current positions of the other items (the moved item itself is ignored).
 */
export function positionForIndex(
  orderedIds: readonly string[],
  index: number,
  positionOf: (id: string) => number,
): number {
  const before = index > 0 ? positionOf(orderedIds[index - 1]) : undefined
  const after = index < orderedIds.length - 1 ? positionOf(orderedIds[index + 1]) : undefined
  return positionBetween(before, after)
}

/** True when two neighbours are so close that floating point can no longer split them. */
export function needsRebalance(positions: readonly number[]): boolean {
  const sorted = [...positions].sort((a, b) => a - b)
  return sorted.some((value, i) => i > 0 && value - sorted[i - 1] < 1e-6)
}

export function byPosition<T extends { position: number }>(a: T, b: T): number {
  return a.position - b.position
}
