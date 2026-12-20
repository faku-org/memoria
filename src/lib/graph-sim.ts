/**
 * Deterministic force layout, no dependency.
 *
 * The everyday memory (`group === 'main'`) clusters around its hub at the origin; every imported
 * project dump (`group === 'imports/<slug>'`) is a small satellite cluster placed around it on a
 * sunflower spiral. Forces: pairwise repulsion and collision inside a group, springs along links,
 * a pull of each member to its cluster anchor, and anchor-anchor separation so clusters stay apart.
 * No randomness: seed positions come from the ids, so the same snapshot always settles the same way.
 */
import type { Point } from './graph-camera'
import { radiusOf } from './graph-style'
import type { GraphEdge, GraphNode } from './types'

interface SimNode {
  id: string
  anchor: boolean
  radius: number
  extent: number
  depth: number
  x: number
  y: number
  vx: number
  vy: number
  fixed: boolean
}

interface Spring {
  a: SimNode
  b: SimNode
  rest: number
  k: number
}

const TICKS = 380
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const COLLISION_PAD = 16
const REPULSION = 4600
const REPULSION_CUTOFF = 170
const MAIN_SEED = 24
const SAT_SPACING = 180
const SAT_ORIGIN = 430
const MAIN_ORIGIN_RADIUS = 230
const DAMPING = 0.68
const MAX_STEP = 12
const SAT_BASE_RADIUS = 44
const SAT_MEMBER_STEP = 24
const MIN_SAT_EXTENT = 90
const ANCHOR_GAP = 60
const ANCHOR_STRENGTH = 0.08
const COLLISION_STRENGTH = 0.85
const MAIN_PULL = 0.006
const SAT_PULL = 0.03
const SPRING_BASE = 0.055
const SPRING_REST_PAD = 40
const ALPHA_FLOOR = 0.02
const REPULSION_FLOOR = 0.3

function hash01(value: string): number {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return ((hash >>> 0) % 100003) / 100003
}

function pickAnchor(members: GraphNode[]): GraphNode {
  const hub = members.find((node) => node.hub)
  if (hub) return hub
  const sorted = [...members].sort(
    (a, b) => b.degree - a.degree || a.id.localeCompare(b.id),
  )
  return sorted[0] as GraphNode
}

function makeSim(
  node: GraphNode,
  anchor: boolean,
  x: number,
  y: number,
  depth = 0,
): SimNode {
  return {
    id: node.id,
    anchor,
    radius: radiusOf(node),
    extent: 0,
    depth,
    x,
    y,
    vx: 0,
    vy: 0,
    fixed: anchor && node.group === 'main',
  }
}

function seedMain(members: GraphNode[]): SimNode[] {
  const anchor = pickAnchor(members)
  const rest = members
    .filter((node) => node.id !== anchor.id)
    .sort((a, b) => a.id.localeCompare(b.id))
  const list = [makeSim(anchor, true, 0, 0)]
  for (const [index, node] of rest.entries()) {
    const angle = index * GOLDEN + (hash01(node.id) - 0.5) * 0.9
    const radius = MAIN_SEED * Math.sqrt(index + 1)
    list.push(
      makeSim(
        node,
        false,
        Math.cos(angle) * radius * 1.08,
        Math.sin(angle) * radius * 0.9,
        radius,
      ),
    )
  }
  return list
}

function seedSatellite(members: GraphNode[], satIndex: number): SimNode[] {
  const anchor = pickAnchor(members)
  const satAngle = satIndex * GOLDEN + 0.7
  const satRadius = SAT_ORIGIN + SAT_SPACING * Math.sqrt(satIndex + 1)
  const ax = Math.cos(satAngle) * satRadius
  const ay = Math.sin(satAngle) * satRadius * 0.86
  const rest = members
    .filter((node) => node.id !== anchor.id)
    .sort((a, b) => a.id.localeCompare(b.id))
  const list = [makeSim(anchor, true, ax, ay)]
  for (const [index, node] of rest.entries()) {
    const angle = index * GOLDEN + hash01(node.id) * 1.4
    const radius = SAT_BASE_RADIUS + SAT_MEMBER_STEP * Math.sqrt(index)
    list.push(
      makeSim(
        node,
        false,
        ax + Math.cos(angle) * radius,
        ay + Math.sin(angle) * radius,
        radius,
      ),
    )
  }
  return list
}

function setExtents(groups: Map<string, SimNode[]>): void {
  for (const [key, list] of groups) {
    let extent = 0
    for (const sim of list) {
      sim.extent = sim.depth + sim.radius + COLLISION_PAD
      extent = Math.max(extent, sim.extent)
    }
    const center = list.find((sim) => sim.anchor)
    if (center) {
      center.extent = Math.max(
        key === 'main' ? MAIN_ORIGIN_RADIUS : MIN_SAT_EXTENT,
        extent,
      )
    }
  }
}

function seedNodes(nodes: GraphNode[]): {
  sims: SimNode[]
  groups: Map<string, SimNode[]>
} {
  const byGroup = new Map<string, GraphNode[]>()
  for (const node of nodes) {
    const list = byGroup.get(node.group)
    if (list) list.push(node)
    else byGroup.set(node.group, [node])
  }
  const groups = new Map<string, SimNode[]>()
  const main = byGroup.get('main')
  if (main && main.length > 0) groups.set('main', seedMain(main))
  const satellites = [...byGroup.keys()]
    .filter((key) => key !== 'main' && (byGroup.get(key)?.length ?? 0) > 0)
    .sort(
      (a, b) =>
        (byGroup.get(b)?.length ?? 0) - (byGroup.get(a)?.length ?? 0) ||
        a.localeCompare(b),
    )
  satellites.forEach((key, satIndex) => {
    const members = byGroup.get(key) ?? []
    groups.set(key, seedSatellite(members, satIndex))
  })
  setExtents(groups)
  const sims: SimNode[] = []
  for (const list of groups.values()) sims.push(...list)
  return { sims, groups }
}

function buildSprings(
  edges: GraphEdge[],
  byId: Map<string, SimNode>,
): Spring[] {
  const springs: Spring[] = []
  for (const edge of edges) {
    const a = byId.get(edge.from)
    const b = byId.get(edge.to)
    if (!a || !b || a === b) continue
    const weight = Math.min(3, edge.weight)
    springs.push({
      a,
      b,
      rest: a.radius + b.radius + SPRING_REST_PAD,
      k: SPRING_BASE * (0.55 + 0.45 * weight),
    })
  }
  return springs
}

function collectAnchors(groups: Map<string, SimNode[]>): {
  list: SimNode[]
  byGroup: Map<string, SimNode>
} {
  const list: SimNode[] = []
  const byGroup = new Map<string, SimNode>()
  for (const [key, members] of groups) {
    const anchor = members.find((sim) => sim.anchor) ?? members[0]
    if (!anchor) continue
    byGroup.set(key, anchor)
    if (anchor.anchor) list.push(anchor)
  }
  return { list, byGroup }
}

function applyPairForces(list: SimNode[], alpha: number): void {
  for (let i = 0; i < list.length; i++) {
    const a = list[i]!
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j]!
      let dx = b.x - a.x
      let dy = b.y - a.y
      let dist = Math.hypot(dx, dy)
      if (dist < 0.01) {
        dx = hash01(a.id + b.id) - 0.5
        dy = hash01(b.id + a.id) - 0.5
        dist = 0.5
      }
      const ux = dx / dist
      const uy = dy / dist
      let mag = 0
      if (dist < REPULSION_CUTOFF) {
        mag += (REPULSION * Math.max(alpha, REPULSION_FLOOR)) / (dist * dist)
      }
      const minDist = a.radius + b.radius + COLLISION_PAD
      if (dist < minDist) mag += (minDist - dist) * COLLISION_STRENGTH
      a.vx -= ux * mag
      a.vy -= uy * mag
      b.vx += ux * mag
      b.vy += uy * mag
    }
  }
}

function applyAnchorForces(anchors: SimNode[]): void {
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i]!
    for (let j = i + 1; j < anchors.length; j++) {
      const b = anchors[j]!
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dist = Math.max(0.01, Math.hypot(dx, dy))
      const want = a.extent + b.extent + ANCHOR_GAP
      if (dist >= want) continue
      const push = ((want - dist) / dist) * ANCHOR_STRENGTH
      if (!a.fixed) {
        a.vx -= dx * push
        a.vy -= dy * push
      }
      if (!b.fixed) {
        b.vx += dx * push
        b.vy += dy * push
      }
    }
  }
}

function applySprings(springs: Spring[], alpha: number): void {
  for (const { a, b, rest, k } of springs) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const dist = Math.max(0.01, Math.hypot(dx, dy))
    const move = (dist - rest) * k * alpha
    const ux = (dx / dist) * move
    const uy = (dy / dist) * move
    if (!a.fixed) {
      a.vx += ux
      a.vy += uy
    }
    if (!b.fixed) {
      b.vx -= ux
      b.vy -= uy
    }
  }
}

function applyGroupPull(
  groups: Map<string, SimNode[]>,
  anchors: Map<string, SimNode>,
  alpha: number,
): void {
  for (const [key, members] of groups) {
    const anchor = anchors.get(key)
    if (!anchor) continue
    const pull = key === 'main' ? MAIN_PULL : SAT_PULL
    for (const node of members) {
      if (node === anchor || node.fixed) continue
      node.vx += (anchor.x - node.x) * pull * alpha
      node.vy += (anchor.y - node.y) * pull * alpha
    }
  }
}

function integrate(sims: SimNode[]): void {
  for (const sim of sims) {
    if (sim.fixed) {
      sim.vx = 0
      sim.vy = 0
      continue
    }
    sim.vx *= DAMPING
    sim.vy *= DAMPING
    sim.x += Math.max(-MAX_STEP, Math.min(MAX_STEP, sim.vx))
    sim.y += Math.max(-MAX_STEP, Math.min(MAX_STEP, sim.vy))
  }
}

/** Runs the layout synchronously and returns final world positions keyed by node id. */
export function computeLayout(
  nodes: GraphNode[],
  edges: GraphEdge[],
): Map<string, Point> {
  const { sims, groups } = seedNodes(nodes)
  const byId = new Map(sims.map((sim) => [sim.id, sim]))
  const springs = buildSprings(edges, byId)
  const anchors = collectAnchors(groups)
  for (let tick = 0; tick < TICKS; tick++) {
    const progress = tick / (TICKS - 1)
    const alpha = (1 - progress) * 0.98 + ALPHA_FLOOR
    for (const list of groups.values()) applyPairForces(list, alpha)
    applyAnchorForces(anchors.list)
    applySprings(springs, alpha)
    applyGroupPull(groups, anchors.byGroup, alpha)
    integrate(sims)
  }
  const out = new Map<string, Point>()
  for (const sim of sims) out.set(sim.id, { x: sim.x, y: sim.y })
  return out
}
