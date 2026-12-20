import { useRef } from 'react'
import type { Point } from '@/lib/graph-camera'
import { copy } from '@/lib/copy'
import type { GraphIndex } from '@/lib/graph-model'
import type { GraphData } from '@/lib/types'
import { type CanvasHandle, GraphCanvas } from './GraphCanvas'
import { GraphFilters } from './GraphFilters'
import { GraphChrome, GraphEmpty, SearchResults } from './GraphOverlays'
import { useGraphFilters } from './use-graph-filters'

export interface GraphSectionProps {
  data: GraphData
  index: GraphIndex
  positions: Map<string, Point>
  selectedId: string | null
  dockInset: number
  onSelect: (id: string | null) => void
}

/** The graph area: filters above, full-height canvas, overlays over it. */
export function GraphSection({
  data,
  index,
  positions,
  selectedId,
  dockInset,
  onSelect,
}: GraphSectionProps) {
  const canvasRef = useRef<CanvasHandle>(null)
  const filters = useGraphFilters(data, index)
  const hasQuery = filters.query.trim().length > 0
  const label = copy.grafo.canvasLabel(
    filters.visibleNodes.length,
    filters.view.edges.length,
  )
  const stats = copy.grafo.stats(
    filters.visibleNodes.length,
    data.nodes.length,
    filters.view.edges.length,
    data.edges.length,
  )

  return (
    <section
      aria-label={copy.nav.grafo}
      className="flex h-full min-h-0 flex-col"
    >
      <GraphFilters
        state={{
          query: filters.query,
          counts: filters.counts,
          hiddenFolders: filters.hiddenFolders,
          hiddenKinds: filters.hiddenKinds,
        }}
        actions={{
          onQuery: filters.setQuery,
          onToggleFolder: filters.toggleFolder,
          onToggleKind: filters.toggleKind,
        }}
        resultCount={filters.results.length}
      />
      <div className="relative min-h-0 flex-1 bg-bg">
        <GraphCanvas
          ref={canvasRef}
          nodes={filters.visibleNodes}
          edges={filters.view.edges}
          positions={positions}
          adjacency={index.neighbors}
          matches={filters.matches}
          selectedId={selectedId}
          dockInset={dockInset}
          label={label}
          onSelect={onSelect}
        />
        {hasQuery ? (
          <SearchResults
            results={filters.results}
            index={index}
            query={filters.query}
            onSelect={onSelect}
          />
        ) : null}
        {filters.visibleNodes.length === 0 ? (
          <GraphEmpty onReset={filters.resetFilters} />
        ) : null}
        <GraphChrome canvasRef={canvasRef} stats={stats} />
      </div>
    </section>
  )
}
