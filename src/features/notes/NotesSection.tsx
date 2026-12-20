import { Button, Chip, EmptyState, Field } from '@wefaber/ui'
import { Search } from 'runeicons-react'
import { useMemo, useState } from 'react'
import { ShapeSwatch } from '@/components/ShapeSwatch'
import { copy } from '@/lib/copy'
import { formatDate } from '@/lib/format'
import { FOLDER_ORDER } from '@/lib/graph-style'
import { type GraphIndex, searchNodes } from '@/lib/graph-model'
import { ICON_SIZE, SWATCH_SIZE } from '@/lib/sizes'
import type { FolderKey, GraphData, GraphNode } from '@/lib/types'

const PAGE_SIZE = 30

function countByFolder(data: GraphData): Map<FolderKey, number> {
  const counts = new Map<FolderKey, number>()
  for (const node of data.nodes) {
    counts.set(node.folder, (counts.get(node.folder) ?? 0) + 1)
  }
  return counts
}

function NotesSearch({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div className="relative w-full sm:max-w-sm">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
      >
        <Search size={ICON_SIZE.md} />
      </span>
      <label htmlFor="notes-search" className="sr-only">
        {copy.notas.searchLabel}
      </label>
      <Field
        id="notes-search"
        type="search"
        density="compact"
        className="pl-8"
        placeholder={copy.notas.searchPlaceholder}
        value={value}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

function FolderFilter({
  folder,
  folders,
  counts,
  total,
  onChange,
}: {
  folder: FolderKey | null
  folders: FolderKey[]
  counts: Map<FolderKey, number>
  total: number
  onChange: (folder: FolderKey | null) => void
}) {
  return (
    <div
      role="group"
      aria-label={copy.grafo.typesFilter}
      className="flex flex-wrap items-center gap-1.5"
    >
      <Chip selected={folder === null} onClick={() => onChange(null)}>
        {copy.notas.allFolders}{' '}
        <span className="ml-1 tabular-nums opacity-75">{total}</span>
      </Chip>
      {folders.map((key) => (
        <Chip
          key={key}
          selected={folder === key}
          onClick={() => onChange(key)}
          className="gap-1.5"
        >
          <ShapeSwatch
            folder={key}
            size={SWATCH_SIZE.xs}
            color="currentColor"
          />
          <span>{copy.folders[key]}</span>
          <span className="tabular-nums opacity-75">{counts.get(key)}</span>
        </Chip>
      ))}
    </div>
  )
}

function NoteRow({
  node,
  selected,
  onSelect,
}: {
  node: GraphNode
  selected: boolean
  onSelect: (id: string) => void
}) {
  const meta = [
    copy.folders[node.folder],
    copy.detail.connectionsCount(node.degree),
  ]
  if (node.updated) meta.push(formatDate(node.updated))
  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        aria-current={selected ? 'true' : undefined}
        className={`flex w-full items-start gap-3 rounded-card border border-border px-3.5 py-3 text-left transition-colors duration-(--dur-fast) hover:bg-surface-2 focus-visible:bg-surface-2 ${
          selected ? 'bg-surface-2' : 'bg-surface'
        }`}
      >
        <ShapeSwatch
          folder={node.folder}
          size={SWATCH_SIZE.md}
          className="mt-1"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-lg font-medium text-text">
            {node.title}
          </span>
          <span className="mt-0.5 line-clamp-2 block text-body text-muted">
            {node.description || node.id}
          </span>
          <span className="mt-1.5 flex flex-wrap items-center gap-x-1.5 font-mono text-caption text-muted">
            {meta.map((part) => (
              <span key={part} className="tabular-nums">
                {part}
              </span>
            ))}
          </span>
        </span>
      </button>
    </li>
  )
}

function buildResults(
  data: GraphData,
  index: GraphIndex,
  query: string,
  folder: FolderKey | null,
): GraphNode[] {
  const trimmed = query.trim()
  const base = trimmed
    ? searchNodes(index, trimmed)
        .ids.map((id) => index.nodes.get(id))
        .filter((node): node is GraphNode => Boolean(node))
    : [...data.nodes].sort(
        (a, b) => b.degree - a.degree || a.title.localeCompare(b.title),
      )
  return folder ? base.filter((node) => node.folder === folder) : base
}

function NotesResults({
  results,
  visible,
  remaining,
  selectedId,
  onSelect,
  filtered,
  onClearFilters,
  onMore,
}: {
  results: GraphNode[]
  visible: GraphNode[]
  remaining: number
  selectedId: string | null
  onSelect: (id: string) => void
  filtered: boolean
  onClearFilters: () => void
  onMore: () => void
}) {
  if (results.length === 0) {
    return (
      <div className="mt-4">
        <EmptyState>
          <p>{copy.notas.noResults}</p>
          {filtered ? (
            <Button
              className="mt-3"
              variant="secondary"
              onClick={onClearFilters}
            >
              {copy.notas.clearFilters}
            </Button>
          ) : null}
        </EmptyState>
      </div>
    )
  }
  return (
    <>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {visible.map((node) => (
          <NoteRow
            key={node.id}
            node={node}
            selected={node.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </ul>
      {remaining > 0 ? (
        <div className="mt-4 flex justify-center">
          <Button size="md" variant="secondary" onClick={onMore}>
            {copy.notas.more(Math.min(PAGE_SIZE, remaining))}
          </Button>
        </div>
      ) : null}
    </>
  )
}

export interface NotesSectionProps {
  data: GraphData
  index: GraphIndex
  selectedId: string | null
  onSelect: (id: string) => void
}

/** Searchable index of notes; the chips above the list filter by folder. */
export function NotesSection({
  data,
  index,
  selectedId,
  onSelect,
}: NotesSectionProps) {
  const [query, setQuery] = useState('')
  const [folder, setFolder] = useState<FolderKey | null>(null)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const counts = useMemo(() => countByFolder(data), [data])
  const folders = FOLDER_ORDER.filter((key) => (counts.get(key) ?? 0) > 0)
  const results = useMemo(
    () => buildResults(data, index, query, folder),
    [data, index, query, folder],
  )
  const visible = results.slice(0, limit)
  const remaining = results.length - visible.length
  const filtered = query.trim().length > 0 || folder !== null
  const clearFilters = () => {
    setQuery('')
    setFolder(null)
    setLimit(PAGE_SIZE)
  }
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6">
      <header>
        <h1 className="text-h1 font-semibold text-text">{copy.nav.notas}</h1>
        <p className="mt-1 max-w-2xl text-body-lg text-muted">
          {copy.notas.lead(data.nodes.length)}
        </p>
      </header>
      <div className="mt-4 flex flex-col gap-2.5">
        <NotesSearch
          value={query}
          onChange={(value) => {
            setQuery(value)
            setLimit(PAGE_SIZE)
          }}
        />
        <FolderFilter
          folder={folder}
          folders={folders}
          counts={counts}
          total={data.nodes.length}
          onChange={(key) => {
            setFolder(key)
            setLimit(PAGE_SIZE)
          }}
        />
        <p
          aria-live="polite"
          className="font-mono text-meta tabular-nums text-muted"
        >
          {copy.notas.results(results.length)}
        </p>
      </div>
      <NotesResults
        results={results}
        visible={visible}
        remaining={remaining}
        selectedId={selectedId}
        onSelect={onSelect}
        filtered={filtered}
        onClearFilters={clearFilters}
        onMore={() => setLimit((current) => current + PAGE_SIZE)}
      />
    </section>
  )
}
