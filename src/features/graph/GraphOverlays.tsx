import { Button, EmptyState, IconButton } from '@wefaber/ui'
import { Minus, Move, Plus } from 'runeicons-react'
import type { RefObject } from 'react'
import { ShapeSwatch } from '@/components/ShapeSwatch'
import { copy } from '@/lib/copy'
import { SWATCH_SIZE } from '@/lib/sizes'
import { ROW_BUTTON, ROW_LABEL } from '@/lib/styles'
import type { GraphIndex } from '@/lib/graph-model'
import type { CanvasHandle } from './GraphCanvas'

/** Floating result list over the canvas while the search has text. */
export function SearchResults({
  results,
  index,
  query,
  onSelect,
}: {
  results: string[]
  index: GraphIndex
  query: string
  onSelect: (id: string) => void
}) {
  return (
    <div className="absolute left-3 top-3 z-10 w-72 max-w-[calc(100%-1.5rem)] rounded-panel border border-border bg-surface p-1.5 shadow-float">
      <div className="flex items-center justify-between gap-2 px-2 py-1">
        <span className="font-mono text-caption text-muted">
          {copy.grafo.results(results.length)}
        </span>
      </div>
      {results.length === 0 ? (
        <p className="px-2 pb-1.5 text-body text-muted">
          {copy.grafo.noResults(query.trim())}
        </p>
      ) : (
        <ul className="max-h-72 space-y-0.5 overflow-y-auto">
          {results.map((id) => {
            const node = index.nodes.get(id)
            if (!node) return null
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => onSelect(id)}
                  className={ROW_BUTTON}
                >
                  <ShapeSwatch folder={node.folder} size={SWATCH_SIZE.sm} />
                  <span className={ROW_LABEL}>{node.title}</span>
                  <span className="shrink-0 font-mono text-caption text-muted">
                    {copy.folders[node.folder]}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Shown when the filters hide every note. */
export function GraphEmpty({ onReset }: { onReset: () => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center p-6">
      <div className="pointer-events-auto w-full max-w-sm">
        <EmptyState className="bg-bg">
          <p>{copy.grafo.emptyTitle}</p>
          <Button className="mt-3" variant="primary" onClick={onReset}>
            {copy.grafo.emptyAction}
          </Button>
        </EmptyState>
      </div>
    </div>
  )
}

/** Static zoom controls (bottom right) and the visible-count pill (bottom left). */
export function GraphChrome({
  canvasRef,
  stats,
}: {
  canvasRef: RefObject<CanvasHandle | null>
  stats: string
}) {
  return (
    <>
      <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-1 rounded-panel border border-border bg-surface p-1 shadow-float">
        <IconButton
          label={copy.grafo.zoomIn}
          icon={<Plus size={16} />}
          onClick={() => canvasRef.current?.zoomBy(1.25)}
        />
        <IconButton
          label={copy.grafo.zoomOut}
          icon={<Minus size={16} />}
          onClick={() => canvasRef.current?.zoomBy(0.8)}
        />
        <IconButton
          label={copy.grafo.fit}
          icon={<Move size={16} />}
          onClick={() => canvasRef.current?.fitVisible()}
        />
      </div>
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden rounded-control border border-border bg-surface px-2.5 py-1 font-mono text-caption tabular-nums text-muted shadow-float sm:block">
        {stats}
      </div>
    </>
  )
}
