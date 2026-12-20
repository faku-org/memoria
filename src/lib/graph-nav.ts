import type { Point } from './graph-camera'

export type Direction = 'left' | 'right' | 'up' | 'down'

const DIRECTION_VECTORS: Record<Direction, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
}

/** Keyboard arrow navigation: the neighbor that lies most clearly in `direction`. */
export function pickNeighbor(
  positions: Map<string, Point>,
  fromId: string,
  candidates: string[],
  direction: Direction,
): string | null {
  const from = positions.get(fromId)
  if (!from) return null
  const vector = DIRECTION_VECTORS[direction]
  let best: string | null = null
  let bestScore = Number.POSITIVE_INFINITY
  for (const id of candidates) {
    const point = positions.get(id)
    if (!point) continue
    const dx = point.x - from.x
    const dy = point.y - from.y
    const distance = Math.hypot(dx, dy)
    if (distance < 0.01) continue
    const along = dx * vector.x + dy * vector.y
    const perpendicular = Math.abs(dx * vector.y - dy * vector.x)
    const score = perpendicular * 1.8 + distance - along * 0.55
    if (along <= 0 && bestScore < Number.POSITIVE_INFINITY) continue
    if (score < bestScore) {
      bestScore = score
      best = id
    }
  }
  return best
}
