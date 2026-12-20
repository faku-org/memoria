import type {
  EdgeKind,
  FolderKey,
  GraphData,
  GraphEdge,
  GraphNode,
} from './types'

export interface NeighborRef {
  id: string
  kinds: EdgeKind[]
  weight: number
}

export interface GraphIndex {
  nodes: Map<string, GraphNode>
  edges: GraphEdge[]
  out: Map<string, NeighborRef[]>
  in: Map<string, NeighborRef[]>
  neighbors: Map<string, string[]>
}

export interface GraphView {
  nodeIds: Set<string>
  edges: GraphEdge[]
}

export interface SearchResult {
  ids: string[]
  set: Set<string>
}

export function buildGraphIndex(data: GraphData): GraphIndex {
  const nodes = new Map(data.nodes.map((node) => [node.id, node]))
  const out = new Map<string, NeighborRef[]>()
  const incoming = new Map<string, NeighborRef[]>()
  const neighbors = new Map<string, Set<string>>()
  const push = (
    map: Map<string, NeighborRef[]>,
    id: string,
    ref: NeighborRef,
  ) => {
    const list = map.get(id)
    if (list) list.push(ref)
    else map.set(id, [ref])
  }
  const touch = (id: string, other: string) => {
    const set = neighbors.get(id)
    if (set) set.add(other)
    else neighbors.set(id, new Set([other]))
  }
  for (const edge of data.edges) {
    push(out, edge.from, {
      id: edge.to,
      kinds: edge.kinds,
      weight: edge.weight,
    })
    push(incoming, edge.to, {
      id: edge.from,
      kinds: edge.kinds,
      weight: edge.weight,
    })
    touch(edge.from, edge.to)
    touch(edge.to, edge.from)
  }
  const byWeight = (a: NeighborRef, b: NeighborRef) =>
    b.weight - a.weight || a.id.localeCompare(b.id)
  for (const list of out.values()) list.sort(byWeight)
  for (const list of incoming.values()) list.sort(byWeight)
  const neighborIds = new Map<string, string[]>()
  for (const [id, set] of neighbors) neighborIds.set(id, [...set].sort())
  return {
    nodes,
    edges: data.edges,
    out,
    in: incoming,
    neighbors: neighborIds,
  }
}

/** Visible nodes after folder filters; edges need both ends visible and an allowed kind. */
export function filterGraph(
  index: GraphIndex,
  hiddenFolders: ReadonlySet<FolderKey>,
  hiddenKinds: ReadonlySet<EdgeKind>,
): GraphView {
  const nodeIds = new Set<string>()
  for (const node of index.nodes.values()) {
    if (!hiddenFolders.has(node.folder)) nodeIds.add(node.id)
  }
  const edges = index.edges.filter(
    (edge) =>
      nodeIds.has(edge.from) &&
      nodeIds.has(edge.to) &&
      edge.kinds.some((kind) => !hiddenKinds.has(kind)),
  )
  return { nodeIds, edges }
}

export function normalizeQuery(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/** Ranked note ids matching every whitespace-separated term (title, path, description). */
export function searchNodes(index: GraphIndex, query: string): SearchResult {
  const normalized = normalizeQuery(query)
  const ids: string[] = []
  const set = new Set<string>()
  if (!normalized) return { ids, set }
  const terms = normalized.split(/\s+/)
  const scored: { id: string; score: number; title: string }[] = []
  for (const node of index.nodes.values()) {
    const title = normalizeQuery(node.title)
    const path = normalizeQuery(node.id)
    const description = normalizeQuery(node.description)
    const haystack = `${title} ${path} ${description}`
    if (!terms.every((term) => haystack.includes(term))) continue
    let score = node.degree * 0.2
    if (title === normalized) score += 200
    if (title.startsWith(normalized)) score += 120
    if (title.includes(normalized)) score += 60
    if (path.includes(normalized)) score += 30
    if (description.includes(normalized)) score += 15
    scored.push({ id: node.id, score, title })
  }
  scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
  for (const item of scored) {
    ids.push(item.id)
    set.add(item.id)
  }
  return { ids, set }
}
