/**
 * Builds the graph snapshot the UI renders from a folder of markdown notes (Faku's shared memory).
 *
 * Nodes are `.md` files; edges are internal links found in the body: markdown links, wikilinks and
 * backtick references to `.md` paths. Activity comes from `log.md` entries. Nothing leaves the machine:
 * the snapshot is generated at dev/build time and is not committed.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, extname, join, posix, relative, resolve } from 'node:path'
import type {
  ActivityEntry,
  EdgeKind,
  FolderKey,
  GraphData,
  GraphEdge,
  GraphNode,
} from '../src/lib/types.ts'

const SKIP_DIRS = new Set(['.git', 'node_modules', '.obsidian', '.trash'])
const FOLDERS = new Set<FolderKey>([
  'areas',
  'topics',
  'projects',
  'people',
  'index',
  'imports',
])
const KIND_ORDER: EdgeKind[] = ['wiki', 'link', 'ref']

const LINK_RE = /(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
const WIKI_RE = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g
const REF_RE = /`([^`\n]+)`/g
const EXTERNAL_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i

interface Frontmatter {
  fields: Record<string, string>
  body: string
  hasFrontmatter: boolean
}

function parseFrontmatter(raw: string): Frontmatter {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
  if (!match) return { fields: {}, body: raw, hasFrontmatter: false }
  const fields: Record<string, string> = {}
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line)
    if (!kv) continue
    let value = kv[2].trim()
    const quoted =
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    if (quoted) value = value.slice(1, -1)
    if (value) fields[kv[1].toLowerCase()] = value
  }
  return { fields, body: raw.slice(match[0].length), hasFrontmatter: true }
}

function listMarkdown(root: string): string[] {
  const out: string[] = []
  const visit = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue
      const abs = join(dir, entry.name)
      if (entry.isDirectory()) visit(abs)
      else if (entry.isFile() && extname(entry.name).toLowerCase() === '.md') {
        out.push(relative(root, abs).split('\\').join('/'))
      }
    }
  }
  visit(root)
  return out.sort((a, b) => a.localeCompare(b))
}

function folderOf(id: string): FolderKey {
  const top = id.includes('/') ? id.split('/')[0] : ''
  return FOLDERS.has(top as FolderKey) ? (top as FolderKey) : 'root'
}

const SLUG_PREFIXES = new Set([
  'users',
  'father',
  'documents',
  'proyectos',
  'appdata',
  'local',
  'roaming',
  'claude',
])

/** `C--Users-Father-Documents-Eternum` -> `Eternum`; `E--Proyectos-faku-org-jobit` -> `faku-org-jobit`. */
function slugLabel(slug: string): string {
  const tail = slug.includes('--')
    ? slug.slice(slug.lastIndexOf('--') + 2)
    : slug
  const parts = tail.split('-')
  while (
    parts.length > 1 &&
    SLUG_PREFIXES.has((parts[0] ?? '').toLowerCase())
  ) {
    parts.shift()
  }
  return parts.join('-') || slug
}

function importInfo(id: string): { group: string; label: string } | null {
  const parts = id.split('/')
  if (parts[0] !== 'imports') return null
  const slug = parts.length > 3 ? parts[2] : 'imports'
  return { group: `imports/${slug}`, label: slugLabel(slug) }
}

function firstHeading(body: string): string {
  for (const line of body.split(/\r?\n/)) {
    const match = /^#\s+(.+?)\s*#*\s*$/.exec(line.trim())
    if (match) return match[1].trim()
  }
  return ''
}

function excerpt(body: string): string {
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line || line.startsWith('#') || line.startsWith('```')) continue
    if (/^[-|: ]{3,}$/.test(line)) continue
    const clean = line
      .replace(/^[-*+]\s+(\[[ xX]\]\s*)?/, '')
      .replace(/`/g, '')
      .replace(/\*\*/g, '')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .trim()
    if (!clean) continue
    return clean.length > 180 ? `${clean.slice(0, 177).trimEnd()}…` : clean
  }
  return ''
}

interface Resolver {
  resolve: (from: string, raw: string) => string | null
}

function uniqueTarget(list: string[] | undefined): string | null {
  return list && list.length === 1 ? (list[0] as string) : null
}

function addTo(map: Map<string, string[]>, key: string, id: string): void {
  const list = map.get(key)
  if (list) list.push(id)
  else map.set(key, [id])
}

interface ResolverIndex {
  ids: string[]
  byId: Map<string, string>
  byBase: Map<string, string[]>
  byStem: Map<string, string[]>
  byName: Map<string, string[]>
}

function cleanToken(raw: string): string | null {
  let token = raw.trim().replace(/^<|>$/g, '')
  token = (token.split('#')[0] ?? '').trim()
  if (!token || EXTERNAL_RE.test(token)) return null
  try {
    token = decodeURIComponent(token)
  } catch {
    // Keep the raw token when it is not valid percent-encoding.
  }
  token = token.replace(/\\/g, '/').replace(/^\/+/, '')
  return token || null
}

function lookupPath(
  index: ResolverIndex,
  from: string,
  token: string,
): string | null {
  const rel = posix.normalize(posix.join(posix.dirname(from), token))
  const relHit = index.byId.get(rel.replace(/^\.\//, '').toLowerCase())
  if (relHit) return relHit
  const direct = posix.normalize(token).replace(/^\.\//, '')
  const directHit = index.byId.get(direct.toLowerCase())
  if (directHit) return directHit
  if (!direct.toLowerCase().endsWith('.md')) {
    return index.byId.get(`${direct.toLowerCase()}.md`) ?? null
  }
  return null
}

function lookupByName(index: ResolverIndex, normalized: string): string | null {
  const suffix = index.ids.filter((id) =>
    id.toLowerCase().endsWith(`/${normalized.toLowerCase()}`),
  )
  const suffixHit = uniqueTarget(suffix)
  if (suffixHit) return suffixHit
  if (normalized.includes('/')) return null
  const base = posix.basename(normalized).toLowerCase()
  const baseHit = uniqueTarget(
    index.byBase.get(base) ?? index.byBase.get(`${base}.md`),
  )
  if (baseHit) return baseHit
  if (!base.endsWith('.md')) {
    const stemHit = uniqueTarget(index.byStem.get(base))
    if (stemHit) return stemHit
  }
  return uniqueTarget(index.byName.get(normalized.toLowerCase()))
}

function resolveToken(
  index: ResolverIndex,
  from: string,
  raw: string,
): string | null {
  const token = cleanToken(raw)
  if (!token) return null
  const byPath = lookupPath(index, from, token)
  if (byPath) return byPath
  const normalized = posix.normalize(token).replace(/^\.\//, '')
  return lookupByName(index, normalized)
}

function buildResolver(
  entries: { id: string; name: string }[],
  ids: string[],
): Resolver {
  const byId = new Map<string, string>()
  const byBase = new Map<string, string[]>()
  const byStem = new Map<string, string[]>()
  const byName = new Map<string, string[]>()
  for (const id of ids) {
    byId.set(id.toLowerCase(), id)
    addTo(byBase, basename(id).toLowerCase(), id)
    addTo(byStem, basename(id, extname(id)).toLowerCase(), id)
  }
  for (const entry of entries) addTo(byName, entry.name.toLowerCase(), entry.id)
  const index: ResolverIndex = { ids, byId, byBase, byStem, byName }
  return { resolve: (from, raw) => resolveToken(index, from, raw) }
}

function stripFences(body: string): string {
  return body.replace(/```[\s\S]*?```/g, ' ').replace(/~~~[\s\S]*?~~~/g, ' ')
}

interface FoundLink {
  kind: EdgeKind
  raw: string
  target: string
}

function scanLinks(
  body: string,
  from: string,
  resolver: Resolver,
): FoundLink[] {
  const text = stripFences(body)
  const found: FoundLink[] = []
  for (const match of text.matchAll(WIKI_RE)) {
    const raw = match[1].trim()
    const target = resolver.resolve(from, raw)
    if (target) found.push({ kind: 'wiki', raw, target })
  }
  for (const match of text.matchAll(LINK_RE)) {
    const raw = match[2].trim()
    if (raw.startsWith('#') || EXTERNAL_RE.test(raw)) continue
    const target = resolver.resolve(from, raw)
    if (target) found.push({ kind: 'link', raw, target })
  }
  for (const match of text.matchAll(REF_RE)) {
    const raw = match[1].trim().replace(/[.,;:]+$/, '')
    if (!/\.md(?:#.*)?$/i.test(raw)) continue
    const target = resolver.resolve(from, raw)
    if (target) found.push({ kind: 'ref', raw, target })
  }
  return found
}

interface RawNode {
  id: string
  title: string
  description: string
  folder: FolderKey
  group: string
  groupLabel: string
  hub: boolean
  updated: string | null
  mtime: string
  hasFrontmatter: boolean
  body: string
  name: string
  resolvedLinks: Record<string, string>
}

function readNode(root: string, id: string): RawNode {
  const abs = join(root, id)
  const raw = readFileSync(abs, 'utf8')
  const stat = statSync(abs)
  const fm = parseFrontmatter(raw)
  const body = fm.body.trim()
  const folder = folderOf(id)
  const imported = importInfo(id)
  const group = imported?.group ?? 'main'
  const groupLabel = imported?.label ?? 'memoria principal'
  const base = basename(id)
  const stem = basename(id, extname(id))
  const isMemoryFile = base.toLowerCase() === 'memory.md'
  const name = fm.fields.name || firstHeading(body) || stem
  let title = name
  if (imported && isMemoryFile) title = `${imported.label} · MEMORY`
  const description = fm.fields.description || excerpt(body)
  const updated = fm.fields.updated ?? fm.fields.modified ?? null
  return {
    id,
    title,
    description,
    folder,
    group,
    groupLabel,
    hub: id === 'memory.md' || (folder === 'imports' && isMemoryFile),
    updated,
    mtime: stat.mtime.toISOString(),
    hasFrontmatter: fm.hasFrontmatter,
    body,
    name,
    resolvedLinks: {},
  }
}

/** Two notes can share a frontmatter `name` (`overview`, `ways-of-working` per project): qualify with the parent folder. */
function qualifyDuplicateTitles(raw: RawNode[]): void {
  const counts = new Map<string, number>()
  for (const node of raw)
    counts.set(node.title, (counts.get(node.title) ?? 0) + 1)
  for (const node of raw) {
    if ((counts.get(node.title) ?? 0) < 2) continue
    const parts = node.id.split('/')
    if (parts.length < 2) continue
    const parent = parts[parts.length - 2] ?? ''
    if (parent) node.title = `${parent} · ${node.title}`
  }
}

function parseActivity(logText: string, resolver: Resolver): ActivityEntry[] {
  const entries: ActivityEntry[] = []
  for (const rawLine of logText.split(/\r?\n/)) {
    const match = /^-\s+(\d{4}-\d{2}-\d{2}):?\s+(.+)$/.exec(rawLine.trim())
    if (!match) continue
    const text = match[2].trim()
    const refs = new Set<string>()
    const tokenRe = /`([^`\n]+)`|([A-Za-z0-9_./-]+\.md)\b/g
    for (const token of text.matchAll(tokenRe)) {
      const raw = (token[1] ?? token[2] ?? '').trim().replace(/[.,;:]+$/, '')
      if (!raw) continue
      const target = resolver.resolve('log.md', raw)
      if (target && target !== 'log.md') refs.add(target)
    }
    entries.push({ date: match[1], text, refs: [...refs].sort() })
  }
  return entries.reverse()
}

interface PendingEdge {
  from: string
  to: string
  kinds: Set<EdgeKind>
  weight: number
}

function collectEdges(raw: RawNode[], resolver: Resolver): GraphEdge[] {
  const edgeMap = new Map<string, PendingEdge>()
  for (const node of raw) {
    for (const link of scanLinks(node.body, node.id, resolver)) {
      node.resolvedLinks[link.raw] = link.target
      if (link.target === node.id) continue
      const key = `${node.id}\u0000${link.target}`
      const existing = edgeMap.get(key)
      if (existing) {
        existing.kinds.add(link.kind)
        existing.weight += 1
      } else {
        edgeMap.set(key, {
          from: node.id,
          to: link.target,
          kinds: new Set([link.kind]),
          weight: 1,
        })
      }
    }
  }
  return [...edgeMap.values()]
    .map((edge) => ({
      id: `${edge.from} -> ${edge.to}`,
      from: edge.from,
      to: edge.to,
      kinds: KIND_ORDER.filter((kind) => edge.kinds.has(kind)),
      weight: edge.weight,
    }))
    .sort((a, b) =>
      a.from === b.from
        ? a.to.localeCompare(b.to)
        : a.from.localeCompare(b.from),
    )
}

function computeDegrees(edges: GraphEdge[]): Map<string, number> {
  const degree = new Map<string, number>()
  for (const edge of edges) {
    degree.set(edge.from, (degree.get(edge.from) ?? 0) + 1)
    degree.set(edge.to, (degree.get(edge.to) ?? 0) + 1)
  }
  return degree
}

function buildNodes(raw: RawNode[], edges: GraphEdge[]): GraphNode[] {
  const degree = computeDegrees(edges)
  return raw
    .map(({ name: _name, ...node }) => ({
      ...node,
      degree: degree.get(node.id) ?? 0,
    }))
    .sort((a, b) => a.id.localeCompare(b.id))
}

function readActivity(root: string, resolver: Resolver): ActivityEntry[] {
  const logPath = join(root, 'log.md')
  return existsSync(logPath)
    ? parseActivity(readFileSync(logPath, 'utf8'), resolver)
    : []
}

/**
 * Scans `root` and returns the graph snapshot. Deterministic for the same files (pass `generatedAt`
 * in tests to pin the timestamp).
 */
export function buildGraph(
  root: string,
  options: { generatedAt?: string } = {},
): GraphData {
  if (!existsSync(root)) {
    throw new Error(`La carpeta de memoria no existe: ${root}`)
  }
  const ids = listMarkdown(root)
  const raw = ids.map((id) => readNode(root, id))
  qualifyDuplicateTitles(raw)
  const resolver = buildResolver(
    raw.map((node) => ({ id: node.id, name: node.name })),
    ids,
  )
  const edges = collectEdges(raw, resolver)
  return {
    generatedAt: options.generatedAt ?? new Date().toISOString(),
    source: resolve(root).replace(/\\/g, '/'),
    nodes: buildNodes(raw, edges),
    edges,
    activity: readActivity(root, resolver),
  }
}
