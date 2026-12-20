import type { Camera, Point, Viewport } from '@/lib/graph-camera'
import { panBy, worldToScreen, zoomAt } from '@/lib/graph-camera'
import { type Direction, pickNeighbor } from '@/lib/graph-nav'
import { type Palette, readFonts, readPalette } from '@/lib/graph-palette'
import { drawGraph, screenRadius } from '@/lib/graph-render'
import { radiusOf } from '@/lib/graph-style'
import { boundsOf, fitBounds, focusPoint } from '@/lib/graph-viewport'
import { CAMERA_TWEEN_MS, DRAG_THRESHOLD } from '@/lib/motion'
import type { GraphEdge, GraphNode } from '@/lib/types'

export interface HoverInfo {
  id: string
  /** Tooltip top-left in canvas coordinates, already clamped to the viewport. */
  x: number
  y: number
}

export interface GraphScene {
  nodes: GraphNode[]
  edges: GraphEdge[]
  positions: Map<string, Point>
  adjacency: Map<string, string[]>
  matches: Set<string> | null
  selectedId: string | null
  dockInset: number
  onSelect: (id: string | null) => void
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  lastX: number
  lastY: number
  moved: boolean
}

interface Tween {
  from: Camera
  to: Camera
  start: number
}

const KEY_ZOOM_IN = new Set(['+', '='])
const KEY_ZOOM_OUT = new Set(['-', '_'])
const ARROW_DIRECTIONS: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
}
const TOOLTIP_MAX = 240

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

/**
 * Owns the graph canvas: camera (pan/zoom/tween), hover, selection hit-testing, drawing and keyboard
 * navigation. React only forwards DOM events and the latest scene; the controller keeps the loop off
 * React state so wheel and drag stay immediate.
 */
export class GraphController {
  private scene: GraphScene | null = null
  private canvas: HTMLCanvasElement | null = null
  private ctx: CanvasRenderingContext2D | null = null
  private size: Viewport = { width: 0, height: 0 }
  private camera: Camera = { cx: 0, cy: 0, k: 1 }
  private palette: Palette | null = null
  private fonts: { ui: string; mono: string } | null = null
  private hover: HoverInfo | null = null
  private drag: DragState | null = null
  private tween: Tween | null = null
  private raf = 0
  private tweenRaf = 0
  private initialized = false
  private lastSelected: string | null = null
  private readonly onHover: (hover: HoverInfo | null) => void

  constructor(onHover: (hover: HoverInfo | null) => void) {
    this.onHover = onHover
  }

  attach(canvas: HTMLCanvasElement): void {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
  }

  destroy(): void {
    this.cancelTween()
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    this.canvas = null
    this.ctx = null
  }

  setScene(next: GraphScene): void {
    const prevSelected = this.scene?.selectedId ?? null
    this.scene = next
    this.lastSelected = next.selectedId
    if (next.selectedId && next.selectedId !== prevSelected) {
      this.focusSelected(true)
    }
    this.draw()
  }

  resize(width: number, height: number): void {
    const canvas = this.canvas
    if (!canvas) return
    if (this.size.width === width && this.size.height === height) {
      this.draw()
      return
    }
    this.size = { width, height }
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    if (!this.initialized) {
      this.initialized = true
      this.initialFit()
      if (this.lastSelected) this.focusSelected(false)
    }
    this.draw()
  }

  zoomBy(factor: number): void {
    this.cancelTween()
    const center = {
      x: this.freeCenterX(),
      y: this.size.height / 2,
    }
    this.camera = zoomAt(this.camera, this.size, center, factor)
    this.draw()
  }

  fitVisible(): void {
    const scene = this.scene
    if (!scene) return
    const inset =
      scene.dockInset > 0 && this.size.width > scene.dockInset + 260
        ? scene.dockInset
        : 0
    const camera = this.fitIds(
      scene.nodes.map((node) => node.id),
      70,
      inset,
    )
    if (camera) this.animateTo(camera)
  }

  wheel(x: number, y: number, deltaY: number): void {
    this.cancelTween()
    const factor = Math.exp(-deltaY * 0.0015)
    this.camera = zoomAt(this.camera, this.size, { x, y }, factor)
    this.draw()
  }

  pointerDown(pointerId: number, x: number, y: number): void {
    if (!this.scene) return
    this.cancelTween()
    this.drag = {
      pointerId,
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      moved: false,
    }
    this.updateHover(null, x, y)
    this.setCursor('grabbing')
  }

  pointerMove(pointerId: number, x: number, y: number): void {
    const drag = this.drag
    if (drag && drag.pointerId === pointerId) {
      if (
        !drag.moved &&
        Math.hypot(x - drag.startX, y - drag.startY) > DRAG_THRESHOLD
      ) {
        drag.moved = true
      }
      if (!drag.moved) return
      this.camera = panBy(this.camera, x - drag.lastX, y - drag.lastY)
      drag.lastX = x
      drag.lastY = y
      this.draw()
      return
    }
    const hit = this.hitTest(x, y)
    if (hit !== (this.hover?.id ?? null)) {
      this.updateHover(hit, x, y)
      this.setCursor(hit ? 'pointer' : 'grab')
      this.draw()
    }
  }

  pointerUp(pointerId: number, x: number, y: number): void {
    const drag = this.drag
    if (!drag || drag.pointerId !== pointerId) return
    this.drag = null
    const hit = this.hitTest(x, y)
    if (!drag.moved) this.scene?.onSelect(hit)
    this.updateHover(null, x, y)
    this.setCursor(hit ? 'pointer' : 'grab')
    this.draw()
  }

  pointerLeave(): void {
    if (this.drag) return
    this.updateHover(null, 0, 0)
    this.setCursor('grab')
    this.draw()
  }

  keyDown(key: string): boolean {
    if (KEY_ZOOM_IN.has(key)) {
      this.zoomBy(1.25)
      return true
    }
    if (KEY_ZOOM_OUT.has(key)) {
      this.zoomBy(0.8)
      return true
    }
    if (key === '0') {
      this.fitVisible()
      return true
    }
    const direction = ARROW_DIRECTIONS[key]
    const scene = this.scene
    const selected = scene?.selectedId
    if (!direction || !scene || !selected) return false
    const visible = new Set(scene.nodes.map((node) => node.id))
    const candidates = (scene.adjacency.get(selected) ?? []).filter((id) =>
      visible.has(id),
    )
    const next = pickNeighbor(scene.positions, selected, candidates, direction)
    if (next) scene.onSelect(next)
    return true
  }

  private freeCenterX(): number {
    const inset = this.scene?.dockInset ?? 0
    return Math.max(120, (this.size.width - inset) / 2)
  }

  private setCursor(value: string): void {
    if (this.canvas) this.canvas.style.cursor = value
  }

  private tooltipAt(x: number, y: number): { x: number; y: number } {
    const maxLeft = Math.max(8, this.size.width - TOOLTIP_MAX)
    const left = Math.max(8, Math.min(x + 14, maxLeft))
    const top = y > this.size.height - 84 ? Math.max(8, y - 52) : y + 18
    return { x: left, y: top }
  }

  private updateHover(id: string | null, x: number, y: number): void {
    if (!id) {
      if (!this.hover) return
      this.hover = null
      this.onHover(null)
      return
    }
    const pos = this.tooltipAt(x, y)
    this.hover = { id, x: pos.x, y: pos.y }
    this.onHover(this.hover)
  }

  private fitIds(ids: string[], padding: number, inset: number): Camera | null {
    const scene = this.scene
    if (!scene) return null
    const points: Point[] = []
    for (const id of ids) {
      const point = scene.positions.get(id)
      if (point) points.push(point)
    }
    const bounds = boundsOf(points)
    if (!bounds) return null
    return fitBounds(bounds, this.size, padding, inset)
  }

  private initialFit(): void {
    const scene = this.scene
    if (!scene) return
    const main = scene.nodes.filter((node) => node.group === 'main')
    const ids = (main.length > 0 ? main : scene.nodes).map((node) => node.id)
    const camera = this.fitIds(ids, 70, 0)
    if (camera) this.camera = camera
  }

  private focusSelected(animate: boolean): void {
    const id = this.lastSelected
    const scene = this.scene
    if (!id || !scene) return
    if (!scene.nodes.some((node) => node.id === id)) return
    const point = scene.positions.get(id)
    if (!point || this.size.width < 10) return
    const target = focusPoint(
      this.camera,
      this.size,
      point,
      this.freeCenterX(),
      this.size.height / 2,
    )
    if (animate) {
      this.animateTo(target)
      return
    }
    this.camera = target
    this.draw()
  }

  private hitTest(x: number, y: number): string | null {
    const scene = this.scene
    if (!scene) return null
    let best: string | null = null
    let bestSlack = Number.POSITIVE_INFINITY
    for (const node of scene.nodes) {
      const point = scene.positions.get(node.id)
      if (!point) continue
      const screen = worldToScreen(this.camera, this.size, point)
      const radius = screenRadius(radiusOf(node), this.camera.k)
      const slack = Math.hypot(screen.x - x, screen.y - y) - radius
      if (slack <= 5 && slack < bestSlack) {
        bestSlack = slack
        best = node.id
      }
    }
    return best
  }

  private animateTo(target: Camera): void {
    this.cancelTween()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = this.camera
    const close =
      Math.abs(from.cx - target.cx) < 0.5 &&
      Math.abs(from.cy - target.cy) < 0.5 &&
      Math.abs(from.k - target.k) < 0.001
    if (reduce || close) {
      this.camera = target
      this.draw()
      return
    }
    this.tween = { from, to: target, start: performance.now() }
    const step = (now: number) => {
      const tween = this.tween
      if (!tween) return
      const progress = Math.min(1, (now - tween.start) / CAMERA_TWEEN_MS)
      const eased = 1 - Math.pow(1 - progress, 3)
      this.camera = {
        cx: lerp(tween.from.cx, tween.to.cx, eased),
        cy: lerp(tween.from.cy, tween.to.cy, eased),
        k: lerp(tween.from.k, tween.to.k, eased),
      }
      this.draw()
      if (progress < 1) this.tweenRaf = requestAnimationFrame(step)
      else this.tween = null
    }
    this.tweenRaf = requestAnimationFrame(step)
  }

  private cancelTween(): void {
    if (this.tweenRaf) cancelAnimationFrame(this.tweenRaf)
    this.tweenRaf = 0
    this.tween = null
  }

  private draw(): void {
    if (this.raf) return
    this.raf = requestAnimationFrame(() => {
      this.raf = 0
      this.paint()
    })
  }

  private paint(): void {
    const { ctx, canvas, scene } = this
    if (!ctx || !canvas || !scene) return
    if (this.size.width < 2 || this.size.height < 2) return
    const dpr = canvas.width / this.size.width || 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.palette ??= readPalette()
    this.fonts ??= readFonts()
    drawGraph({
      ctx,
      viewport: this.size,
      camera: this.camera,
      palette: this.palette,
      fonts: this.fonts,
      positions: scene.positions,
      nodes: scene.nodes,
      edges: scene.edges,
      adjacency: scene.adjacency,
      selectedId: scene.selectedId,
      hoverId: this.hover?.id ?? null,
      matches: scene.matches,
    })
  }
}
