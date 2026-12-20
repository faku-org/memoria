import { Button, Chip, Field } from '@wefaber/ui'
import { ChevronDown, ChevronUp, Search } from 'runeicons-react'
import { type ReactNode, useState } from 'react'
import { ShapeSwatch } from '@/components/ShapeSwatch'
import { copy } from '@/lib/copy'
import { ICON_SIZE, SWATCH_SIZE } from '@/lib/sizes'
import { EDGE_ORDER, FOLDER_ORDER } from '@/lib/graph-style'
import type { EdgeKind, FolderKey } from '@/lib/types'
import { GraphLegend } from './GraphLegend'

export interface FilterState {
  query: string
  counts: Record<FolderKey, number>
  hiddenFolders: ReadonlySet<FolderKey>
  hiddenKinds: ReadonlySet<EdgeKind>
}

export interface FilterActions {
  onQuery: (value: string) => void
  onToggleFolder: (folder: FolderKey) => void
  onToggleKind: (kind: EdgeKind) => void
}

function FilterGroup({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1.5"
    >
      <span className="mr-0.5 font-mono text-caption text-muted">{label}</span>
      {children}
    </div>
  )
}

function FolderChip({
  folder,
  count,
  active,
  onToggle,
}: {
  folder: FolderKey
  count: number
  active: boolean
  onToggle: () => void
}) {
  return (
    <Chip selected={active} onClick={onToggle} className="gap-1.5">
      <ShapeSwatch folder={folder} size={SWATCH_SIZE.xs} color="currentColor" />
      <span>{copy.folders[folder]}</span>
      <span className="tabular-nums opacity-75">{count}</span>
    </Chip>
  )
}

function KindChip({
  kind,
  active,
  onToggle,
}: {
  kind: EdgeKind
  active: boolean
  onToggle: () => void
}) {
  return (
    <Chip selected={active} onClick={onToggle}>
      {copy.edges[kind]}
    </Chip>
  )
}

function FilterChips({
  folders,
  state,
  actions,
}: {
  folders: FolderKey[]
  state: FilterState
  actions: FilterActions
}) {
  return (
    <>
      <FilterGroup label={copy.grafo.typesFilter}>
        {folders.map((folder) => (
          <FolderChip
            key={folder}
            folder={folder}
            count={state.counts[folder]}
            active={!state.hiddenFolders.has(folder)}
            onToggle={() => actions.onToggleFolder(folder)}
          />
        ))}
      </FilterGroup>
      <FilterGroup label={copy.grafo.kindsFilter}>
        {EDGE_ORDER.map((kind) => (
          <KindChip
            key={kind}
            kind={kind}
            active={!state.hiddenKinds.has(kind)}
            onToggle={() => actions.onToggleKind(kind)}
          />
        ))}
      </FilterGroup>
    </>
  )
}

/** Bar above the graph: search, legend trigger and the folder/edge-kind filters. */
export function GraphFilters({
  state,
  actions,
  resultCount,
}: {
  state: FilterState
  actions: FilterActions
  resultCount: number
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const hasQuery = state.query.trim().length > 0
  const folders = FOLDER_ORDER.filter((folder) => state.counts[folder] > 0)
  return (
    <div className="shrink-0 border-b border-border bg-bg px-4 pb-3 pt-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
          >
            <Search size={ICON_SIZE.md} />
          </span>
          <label htmlFor="graph-search" className="sr-only">
            {copy.grafo.searchLabel}
          </label>
          <Field
            id="graph-search"
            type="search"
            density="compact"
            className="pl-8"
            placeholder={copy.grafo.searchPlaceholder}
            value={state.query}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => actions.onQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && state.query) {
                event.stopPropagation()
                actions.onQuery('')
              }
            }}
          />
        </div>
        {hasQuery ? (
          <span
            aria-live="polite"
            className="font-mono text-meta tabular-nums text-muted"
          >
            {copy.grafo.results(resultCount)}
          </span>
        ) : null}
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            className="gap-1.5 sm:hidden"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
          >
            {filtersOpen ? copy.grafo.filtersHide : copy.grafo.filtersShow}
            {filtersOpen ? (
              <ChevronUp size={ICON_SIZE.sm} />
            ) : (
              <ChevronDown size={ICON_SIZE.sm} />
            )}
          </Button>
          <GraphLegend />
        </div>
      </div>
      <div
        className={`mt-2.5 flex-wrap items-center gap-x-4 gap-y-2 sm:flex ${
          filtersOpen ? 'flex' : 'hidden'
        }`}
      >
        <FilterChips folders={folders} state={state} actions={actions} />
      </div>
    </div>
  )
}
