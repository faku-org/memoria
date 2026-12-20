export type FolderKey =
  | 'root'
  | 'topics'
  | 'areas'
  | 'projects'
  | 'people'
  | 'index'
  | 'imports'

export type EdgeKind = 'wiki' | 'link' | 'ref'

export interface GraphNode {
  /** Relative path inside the memory folder, POSIX separators (e.g. `topics/harness.md`). */
  id: string
  title: string
  description: string
  folder: FolderKey
  /** Layout cluster: `main` for the everyday memory, `imports/<slug>` for imported project dumps. */
  group: string
  groupLabel: string
  /** Hub of its cluster (root `memory.md`, an import's `MEMORY.md`): larger, labelled first. */
  hub: boolean
  updated: string | null
  mtime: string
  degree: number
  hasFrontmatter: boolean
  body: string
  /** Raw link target as written in the note → node id, for clickable links inside the rendered body. */
  resolvedLinks: Record<string, string>
}

export interface GraphEdge {
  id: string
  from: string
  to: string
  kinds: EdgeKind[]
  weight: number
}

export interface ActivityEntry {
  date: string
  text: string
  refs: string[]
}

export interface GraphData {
  generatedAt: string
  source: string
  nodes: GraphNode[]
  edges: GraphEdge[]
  activity: ActivityEntry[]
}
