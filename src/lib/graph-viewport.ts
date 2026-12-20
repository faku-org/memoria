import type { Camera, Point, Viewport } from './graph-camera'

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

const MAX_FIT_K = 2.4
const MIN_FIT_K = 0.08
const FIT_PADDING = 120

export function boundsOf(points: Iterable<Point>): Bounds | null {
  let bounds: Bounds | null = null
  for (const point of points) {
    if (!bounds) {
      bounds = { minX: point.x, minY: point.y, maxX: point.x, maxY: point.y }
      continue
    }
    bounds.minX = Math.min(bounds.minX, point.x)
    bounds.minY = Math.min(bounds.minY, point.y)
    bounds.maxX = Math.max(bounds.maxX, point.x)
    bounds.maxY = Math.max(bounds.maxY, point.y)
  }
  return bounds
}

/**
 * Fits a world box in the viewport with screen padding. `insetRight` leaves room for the detail
 * panel: the content is centered in the free area left of it.
 */
export function fitBounds(
  bounds: Bounds,
  viewport: Viewport,
  padding: number,
  insetRight = 0,
): Camera {
  const freeWidth = Math.max(FIT_PADDING, viewport.width - insetRight)
  const width = Math.max(1, bounds.maxX - bounds.minX)
  const height = Math.max(1, bounds.maxY - bounds.minY)
  const fitWidth = Math.max(0.05, (freeWidth - padding * 2) / width)
  const fitHeight = Math.max(0.05, (viewport.height - padding * 2) / height)
  const k = Math.min(
    MAX_FIT_K,
    Math.max(MIN_FIT_K, Math.min(fitWidth, fitHeight)),
  )
  return {
    k,
    cx: (bounds.minX + bounds.maxX) / 2 + insetRight / (2 * k),
    cy: (bounds.minY + bounds.maxY) / 2,
  }
}

/** Moves the camera so a world point lands on a given screen point, keeping the zoom. */
export function focusPoint(
  cam: Camera,
  viewport: Viewport,
  world: Point,
  screenX: number,
  screenY: number,
): Camera {
  return {
    k: cam.k,
    cx: world.x - (screenX - viewport.width / 2) / cam.k,
    cy: world.y - (screenY - viewport.height / 2) / cam.k,
  }
}
