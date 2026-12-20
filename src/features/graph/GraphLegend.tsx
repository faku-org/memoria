import { Button, Popover } from '@wefaber/ui'
import { useState } from 'react'
import { ShapeSwatch } from '@/components/ShapeSwatch'
import { copy } from '@/lib/copy'
import { SWATCH_SIZE } from '@/lib/sizes'
import {
  EDGE_ORDER,
  EDGE_STYLE,
  FOLDER_ORDER,
  type EdgeStyle,
} from '@/lib/graph-style'

const LEGEND_HEADING = 'px-1 pb-1 font-mono text-caption text-muted'

function EdgeSample({ style }: { style: EdgeStyle }) {
  return (
    <svg
      width="26"
      height="8"
      viewBox="0 0 26 8"
      aria-hidden="true"
      className="shrink-0"
    >
      <line
        x1="0"
        y1="4"
        x2="26"
        y2="4"
        style={{ stroke: `var(${style.token})`, strokeWidth: style.width }}
        strokeDasharray={style.dash ? style.dash.join(' ') : undefined}
      />
    </svg>
  )
}

function LegendContent() {
  return (
    <div className="space-y-3 p-1">
      <section>
        <h2 className={LEGEND_HEADING}>{copy.grafo.legendTypes}</h2>
        <ul className="space-y-1">
          {FOLDER_ORDER.map((folder) => (
            <li
              key={folder}
              className="flex items-center gap-2 px-1 text-body text-text"
            >
              <ShapeSwatch folder={folder} size={SWATCH_SIZE.sm} />
              <span>{copy.folders[folder]}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="border-t border-border pt-2.5">
        <h2 className={LEGEND_HEADING}>{copy.grafo.legendEdges}</h2>
        <ul className="space-y-1.5">
          {EDGE_ORDER.map((kind) => (
            <li
              key={kind}
              className="flex items-center gap-2 px-1 text-body text-text"
            >
              <EdgeSample style={EDGE_STYLE[kind]} />
              <span>{copy.edges[kind]}</span>
              <code className="ml-auto font-mono text-caption text-muted">
                {copy.edgeExamples[kind]}
              </code>
            </li>
          ))}
        </ul>
      </section>
      <section className="border-t border-border pt-2.5">
        <h2 className={LEGEND_HEADING}>{copy.grafo.legendKeys}</h2>
        <p className="px-1 text-caption leading-relaxed text-muted">
          {copy.grafo.keysHint}
        </p>
      </section>
    </div>
  )
}

/** "Leyenda" button: floats the shapes, edge kinds and keyboard shortcuts over the filter bar. */
export function GraphLegend() {
  const [open, setOpen] = useState(false)
  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      label={copy.grafo.legendTitle}
      trigger={(triggerProps) => (
        <Button {...triggerProps} variant="secondary" size="md">
          {copy.grafo.legend}
        </Button>
      )}
    >
      <LegendContent />
    </Popover>
  )
}
