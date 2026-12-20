export interface Point {
  x: number
  y: number
}

/** Camera looks at world point (cx, cy) with zoom k (screen px per world unit). */
export interface Camera {
  cx: number
  cy: number
  k: number
}

export interface Viewport {
  width: number
  height: number
}

const MIN_K = 0.08
const MAX_K = 6

function clampZoom(k: number): number {
  return Math.min(MAX_K, Math.max(MIN_K, k))
}

export function worldToScreen(
  cam: Camera,
  viewport: Viewport,
  point: Point,
): Point {
  return {
    x: (point.x - cam.cx) * cam.k + viewport.width / 2,
    y: (point.y - cam.cy) * cam.k + viewport.height / 2,
  }
}

export function screenToWorld(
  cam: Camera,
  viewport: Viewport,
  point: Point,
): Point {
  return {
    x: (point.x - viewport.width / 2) / cam.k + cam.cx,
    y: (point.y - viewport.height / 2) / cam.k + cam.cy,
  }
}

/** Zooms around a screen point, keeping the world point under it fixed. */
export function zoomAt(
  cam: Camera,
  viewport: Viewport,
  screen: Point,
  factor: number,
): Camera {
  const k = clampZoom(cam.k * factor)
  if (k === cam.k) return cam
  const anchor = screenToWorld(cam, viewport, screen)
  return {
    k,
    cx: anchor.x - (screen.x - viewport.width / 2) / k,
    cy: anchor.y - (screen.y - viewport.height / 2) / k,
  }
}

export function panBy(cam: Camera, dx: number, dy: number): Camera {
  return { ...cam, cx: cam.cx - dx / cam.k, cy: cam.cy - dy / cam.k }
}
