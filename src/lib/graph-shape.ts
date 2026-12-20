import type { ShapeKind } from './graph-style'

const TAU = Math.PI * 2
const fix = (value: number): string => value.toFixed(2)

interface PolygonSpec {
  sides: number
  turn: number
  scale: number
}

const POLYGONS: Partial<Record<ShapeKind, PolygonSpec>> = {
  diamond: { sides: 4, turn: -Math.PI / 2, scale: 1.2 },
  triangle: { sides: 3, turn: -Math.PI / 2, scale: 1.25 },
  hexagon: { sides: 6, turn: 0, scale: 1.06 },
}

const SQUARE_HALF = 0.84
const PLUS_ARM = 1.05
const PLUS_THICKNESS = 0.38

function polygonPoints(sides: number, radius: number, turn: number): string {
  const points: string[] = []
  for (let i = 0; i < sides; i++) {
    const angle = turn + (i / sides) * TAU
    points.push(
      `${fix(Math.cos(angle) * radius)} ${fix(Math.sin(angle) * radius)}`,
    )
  }
  return `${points.join('L')}Z`
}

/** SVG path `d` of a shape centered on the origin, for swatches and the legend. */
export function svgShapePath(kind: ShapeKind, r: number): string {
  if (kind === 'circle' || kind === 'ring') {
    return `M${fix(-r)} 0a${fix(r)} ${fix(r)} 0 1 0 ${fix(2 * r)} 0a${fix(r)} ${fix(r)} 0 1 0 ${fix(-2 * r)} 0Z`
  }
  if (kind === 'square') {
    const s = r * SQUARE_HALF
    return `M${fix(-s)} ${fix(-s)}H${fix(s)}V${fix(s)}H${fix(-s)}Z`
  }
  if (kind === 'plus') {
    const a = r * PLUS_ARM
    const t = r * PLUS_THICKNESS
    return `M${fix(-t)} ${fix(-a)}H${fix(t)}V${fix(-t)}H${fix(a)}V${fix(t)}H${fix(t)}V${fix(a)}H${fix(-t)}V${fix(t)}H${fix(-a)}V${fix(-t)}H${fix(-t)}Z`
  }
  const spec = POLYGONS[kind]
  if (!spec) return ''
  return `M${polygonPoints(spec.sides, r * spec.scale, spec.turn)}`
}

function tracePolygon(
  ctx: CanvasRenderingContext2D,
  sides: number,
  radius: number,
  turn: number,
): void {
  for (let i = 0; i < sides; i++) {
    const angle = turn + (i / sides) * TAU
    const px = Math.cos(angle) * radius
    const py = Math.sin(angle) * radius
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function tracePlus(ctx: CanvasRenderingContext2D, r: number): void {
  const a = r * PLUS_ARM
  const t = r * PLUS_THICKNESS
  ctx.moveTo(-t, -a)
  ctx.lineTo(t, -a)
  ctx.lineTo(t, -t)
  ctx.lineTo(a, -t)
  ctx.lineTo(a, t)
  ctx.lineTo(t, t)
  ctx.lineTo(t, a)
  ctx.lineTo(-t, a)
  ctx.lineTo(-t, t)
  ctx.lineTo(-a, t)
  ctx.lineTo(-a, -t)
  ctx.lineTo(-t, -t)
  ctx.closePath()
}

function traceSquare(ctx: CanvasRenderingContext2D, r: number): void {
  const s = r * SQUARE_HALF
  ctx.moveTo(-s, -s)
  ctx.lineTo(s, -s)
  ctx.lineTo(s, s)
  ctx.lineTo(-s, s)
  ctx.closePath()
}

/** Traces the same shape on a 2D canvas at the current origin. */
export function traceShape(
  ctx: CanvasRenderingContext2D,
  kind: ShapeKind,
  r: number,
): void {
  ctx.beginPath()
  if (kind === 'circle' || kind === 'ring') {
    ctx.arc(0, 0, r, 0, TAU)
    ctx.closePath()
    return
  }
  if (kind === 'square') {
    traceSquare(ctx, r)
    return
  }
  if (kind === 'plus') {
    tracePlus(ctx, r)
    return
  }
  const spec = POLYGONS[kind]
  if (spec) tracePolygon(ctx, spec.sides, r * spec.scale, spec.turn)
}
