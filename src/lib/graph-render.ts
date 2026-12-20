import type { Camera, Point, Viewport } from './graph-camera'
import { worldToScreen } from './graph-camera'
import type { Palette } from './graph-palette'
import { traceShape } from './graph-shape'
import { EDGE_STYLE, FOLDER_STYLE, radiusOf } from './graph-style'
import type { GraphEdge, GraphNode } from './types'

export interface RenderInput {
  ctx: CanvasRenderingContext2D
  viewport: Viewport
  camera: Camera
  palette: Palette
  fonts: { ui: string; mono: string }
  positions: Map<string, Point>
  nodes: GraphNode[]
  edges: GraphEdge[]
  adjacency: Map<string, string[]>
  selectedId: string | null
  hoverId: string | null
  matches: Set<string> | null
}

interface ScreenNode {
  node: GraphNode
  x: number
  y: number
  r: number
}

interface LabelRect {
  x0: number
  y0: number
  x1: number
  y1: number
}

interface EdgePaint {
  alpha: number
  color: string
  width: number
  dash: number[] | null
}

interface LabelCandidate {
  item: ScreenNode
  priority: number
  forced: boolean
}

interface PlacedLabel {
  item: ScreenNode
  strong: boolean
  x: number
  y: number
}

const OFFSCREEN = 90
const MIN_SCREEN_RADIUS = 2.4
const LABEL_FONT_PX = 12
const LABEL_GAP = 6
const LABEL_PAD_X = 2
const LABEL_PAD_Y = 9
const LABEL_HALO = 3

export function screenRadius(worldRadius: number, zoom: number): number {
  return Math.max(MIN_SCREEN_RADIUS, worldRadius * Math.pow(zoom, 0.55))
}

function collectScreenNodes(input: RenderInput): Map<string, ScreenNode> {
  const { camera, viewport, positions, nodes } = input
  const out = new Map<string, ScreenNode>()
  for (const node of nodes) {
    const pos = positions.get(node.id)
    if (!pos) continue
    const point = worldToScreen(camera, viewport, pos)
    const offX = point.x < -OFFSCREEN || point.x > viewport.width + OFFSCREEN
    const offY = point.y < -OFFSCREEN || point.y > viewport.height + OFFSCREEN
    if (offX || offY) continue
    out.set(node.id, {
      node,
      x: point.x,
      y: point.y,
      r: screenRadius(radiusOf(node), camera.k),
    })
  }
  return out
}

function paintFor(
  edge: GraphEdge,
  activeId: string | null,
  matches: Set<string> | null,
  palette: Palette,
): EdgePaint {
  const style = EDGE_STYLE[edge.kinds[0] ?? 'link']
  const base: EdgePaint = {
    alpha: style.alpha,
    color: palette[style.token],
    width: style.width,
    dash: style.dash,
  }
  if (activeId) {
    const connected = edge.from === activeId || edge.to === activeId
    if (connected) {
      return {
        alpha: 0.95,
        color: palette['--accent'],
        width: style.width * 1.45,
        dash: null,
      }
    }
    return { ...base, alpha: 0.07 }
  }
  if (!matches) return base
  const fromMatch = matches.has(edge.from)
  const toMatch = matches.has(edge.to)
  if (fromMatch && toMatch) return { ...base, alpha: 0.85 }
  if (fromMatch || toMatch) return { ...base, alpha: 0.3 }
  return { ...base, alpha: 0.06 }
}

function drawEdges(
  input: RenderInput,
  screen: Map<string, ScreenNode>,
  activeId: string | null,
): void {
  const { ctx, palette, edges, matches } = input
  ctx.lineCap = 'round'
  for (const edge of edges) {
    const a = screen.get(edge.from)
    const b = screen.get(edge.to)
    if (!a || !b) continue
    const paint = paintFor(edge, activeId, matches, palette)
    ctx.globalAlpha = paint.alpha
    ctx.strokeStyle = paint.color
    ctx.lineWidth = paint.width
    ctx.setLineDash(paint.dash ?? [])
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.globalAlpha = 1
}

function nodeAlpha(
  id: string,
  activeId: string | null,
  linked: Set<string>,
  matches: Set<string> | null,
): number {
  if (activeId) return id === activeId || linked.has(id) ? 1 : 0.16
  if (matches) return matches.has(id) ? 1 : 0.18
  return 1
}

function drawRing(
  ctx: CanvasRenderingContext2D,
  item: ScreenNode,
  color: string,
  alpha: number,
  width: number,
  gap: number,
): void {
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.arc(item.x, item.y, item.r + gap, 0, Math.PI * 2)
  ctx.stroke()
}

function drawNodeShape(
  ctx: CanvasRenderingContext2D,
  palette: Palette,
  style: (typeof FOLDER_STYLE)[GraphNode['folder']],
  item: ScreenNode,
): void {
  ctx.save()
  ctx.translate(item.x, item.y)
  if (style.shape === 'ring') {
    ctx.strokeStyle = palette[style.token]
    ctx.lineWidth = Math.max(1.6, item.r * 0.34)
    traceShape(ctx, style.shape, item.r)
    ctx.stroke()
  } else {
    ctx.fillStyle = palette[style.token]
    traceShape(ctx, style.shape, item.r)
    ctx.fill()
  }
  ctx.restore()
}

function drawNodes(
  input: RenderInput,
  screen: Map<string, ScreenNode>,
  activeId: string | null,
  linked: Set<string>,
): void {
  const { ctx, palette, selectedId, hoverId, matches } = input
  const ordered = [...screen.values()].sort(
    (a, b) =>
      Number(a.node.id === selectedId) - Number(b.node.id === selectedId),
  )
  for (const item of ordered) {
    const id = item.node.id
    ctx.globalAlpha = nodeAlpha(id, activeId, linked, matches)
    drawNodeShape(ctx, palette, FOLDER_STYLE[item.node.folder], item)
    if (matches?.has(id) && id !== selectedId) {
      drawRing(ctx, item, palette['--accent'], 0.85, 1.4, 4)
    }
    if (id === hoverId && id !== selectedId) {
      drawRing(ctx, item, palette['--text'], 0.7, 1.4, 4)
    }
    if (id === selectedId) {
      drawRing(ctx, item, palette['--accent'], 1, 2, 5.5)
    }
  }
  ctx.globalAlpha = 1
}

function labelZoom(node: GraphNode): number {
  if (node.hub) return node.group === 'main' ? 0 : 0.5
  if (node.group === 'main') {
    if (node.degree >= 8) return 0.35
    if (node.degree >= 3) return 0.62
    return 0.92
  }
  return 1.15
}

function linkedLabelZoom(node: GraphNode): number {
  return node.group === 'main' ? 0.45 : 0.85
}

function labelPriority(
  input: RenderInput,
  linked: Set<string>,
  activeId: string | null,
  matches: Set<string> | null,
  node: GraphNode,
): number {
  if (node.id === input.selectedId) return 0
  if (node.id === input.hoverId) return 1
  if (node.hub && node.group === 'main') return 2
  if (matches?.has(node.id)) return 3
  if (activeId && linked.has(node.id)) return 4
  return 100 - Math.min(90, node.degree * 4)
}

function labelVisible(
  input: RenderInput,
  node: GraphNode,
  linked: Set<string>,
  activeId: string | null,
  matches: Set<string> | null,
): boolean {
  if (node.id === input.selectedId || node.id === input.hoverId) return true
  if (activeId) {
    return linked.has(node.id) && input.camera.k >= linkedLabelZoom(node)
  }
  if (matches?.has(node.id)) return true
  return input.camera.k >= labelZoom(node)
}

function strongLabel(
  node: GraphNode,
  forced: boolean,
  matches: Set<string> | null,
): boolean {
  if (forced || node.hub || matches?.has(node.id)) return true
  return node.group === 'main' && node.degree >= 3
}

function overlaps(rect: LabelRect, placed: LabelRect[]): boolean {
  return placed.some(
    (other) =>
      rect.x0 < other.x1 &&
      rect.x1 > other.x0 &&
      rect.y0 < other.y1 &&
      rect.y1 > other.y0,
  )
}

function labelCandidates(
  input: RenderInput,
  screen: Map<string, ScreenNode>,
  activeId: string | null,
  linked: Set<string>,
): LabelCandidate[] {
  const { matches } = input
  const candidates: LabelCandidate[] = []
  for (const item of screen.values()) {
    const node = item.node
    if (!labelVisible(input, node, linked, activeId, matches)) continue
    candidates.push({
      item,
      priority: labelPriority(input, linked, activeId, matches, node),
      forced: node.id === input.selectedId || node.id === input.hoverId,
    })
  }
  return candidates.sort(
    (a, b) =>
      a.priority - b.priority ||
      b.item.node.degree - a.item.node.degree ||
      a.item.node.id.localeCompare(b.item.node.id),
  )
}

function placeLabels(
  input: RenderInput,
  screen: Map<string, ScreenNode>,
  activeId: string | null,
  linked: Set<string>,
): PlacedLabel[] {
  const { ctx, fonts, matches } = input
  const placed: LabelRect[] = []
  const out: PlacedLabel[] = []
  for (const candidate of labelCandidates(input, screen, activeId, linked)) {
    const { item, forced } = candidate
    const strong = strongLabel(item.node, forced, matches)
    ctx.font = `${strong ? 600 : 500} ${LABEL_FONT_PX}px ${fonts.ui}`
    const width = ctx.measureText(item.node.title).width
    const x = item.x + item.r + LABEL_GAP
    const y = item.y + 0.5
    const rect: LabelRect = {
      x0: x - LABEL_PAD_X,
      y0: y - LABEL_PAD_Y,
      x1: x + width + LABEL_PAD_X + 2,
      y1: y + LABEL_PAD_Y,
    }
    if (rect.x0 > input.viewport.width || rect.y0 > input.viewport.height) {
      continue
    }
    if (!forced && overlaps(rect, placed)) continue
    placed.push(rect)
    out.push({ item, strong, x, y })
  }
  return out
}

function labelColor(
  input: RenderInput,
  node: GraphNode,
  strong: boolean,
  palette: Palette,
): string {
  if (node.id === input.selectedId) return palette['--accent']
  return strong ? palette['--text'] : palette['--text-muted']
}

function drawLabels(
  input: RenderInput,
  screen: Map<string, ScreenNode>,
  activeId: string | null,
  linked: Set<string>,
): void {
  const { ctx, palette } = input
  const labels = placeLabels(input, screen, activeId, linked)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.lineJoin = 'round'
  for (const label of labels) {
    const title = label.item.node.title
    ctx.globalAlpha = 1
    ctx.strokeStyle = palette['--bg']
    ctx.lineWidth = LABEL_HALO
    ctx.strokeText(title, label.x, label.y)
    ctx.fillStyle = labelColor(input, label.item.node, label.strong, palette)
    ctx.fillText(title, label.x, label.y)
  }
  ctx.globalAlpha = 1
}

/** Draws one frame of the graph on the canvas (device pixel ratio handled by the caller). */
export function drawGraph(input: RenderInput): void {
  const { ctx, viewport } = input
  ctx.clearRect(0, 0, viewport.width, viewport.height)
  const screen = collectScreenNodes(input)
  const activeId = input.hoverId ?? input.selectedId
  const linked = new Set(activeId ? (input.adjacency.get(activeId) ?? []) : [])
  drawEdges(input, screen, activeId)
  drawNodes(input, screen, activeId, linked)
  drawLabels(input, screen, activeId, linked)
}
