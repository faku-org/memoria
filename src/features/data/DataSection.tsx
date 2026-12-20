import { Tile } from '@wefaber/ui'
import { useMemo } from 'react'
import { ShapeSwatch } from '@/components/ShapeSwatch'
import { copy } from '@/lib/copy'
import { formatCount, formatDate, formatDateTime } from '@/lib/format'
import { FOLDER_ORDER, FOLDER_STYLE } from '@/lib/graph-style'
import { SWATCH_SIZE } from '@/lib/sizes'
import { ROW_BUTTON, ROW_LABEL } from '@/lib/styles'
import type { GraphData, GraphNode } from '@/lib/types'

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <li>
      <div className="font-mono text-caption text-muted">{label}</div>
      <div className="mt-0.5 text-h1 font-semibold tabular-nums text-text">
        {value}
      </div>
    </li>
  )
}

function SummaryTile({ data }: { data: GraphData }) {
  const isolated = data.nodes.filter((node) => node.degree === 0).length
  return (
    <Tile title={copy.datos.summary}>
      <ul className="flex flex-wrap gap-x-10 gap-y-3">
        <Kpi label={copy.datos.notes} value={formatCount(data.nodes.length)} />
        <Kpi
          label={copy.datos.connections}
          value={formatCount(data.edges.length)}
        />
        <Kpi label={copy.datos.isolated} value={formatCount(isolated)} />
      </ul>
      <dl className="mt-3 space-y-1 font-mono text-caption text-muted">
        <div className="flex flex-wrap gap-x-2">
          <dt>{copy.datos.source}</dt>
          <dd className="break-all text-text">{data.source}</dd>
        </div>
        <div className="tabular-nums">
          {copy.datos.generated(formatDateTime(data.generatedAt))}
        </div>
      </dl>
    </Tile>
  )
}

function FoldersTile({ data }: { data: GraphData }) {
  const rows = useMemo(() => {
    const counts = new Map<string, number>()
    for (const node of data.nodes) {
      counts.set(node.folder, (counts.get(node.folder) ?? 0) + 1)
    }
    return FOLDER_ORDER.map((folder) => ({
      folder,
      count: counts.get(folder) ?? 0,
    })).filter((row) => row.count > 0)
  }, [data.nodes])
  const total = Math.max(1, data.nodes.length)
  return (
    <Tile title={copy.datos.folders}>
      <ul className="space-y-3">
        {rows.map(({ folder, count }) => (
          <li key={folder}>
            <div className="flex items-center gap-2 text-body text-text">
              <ShapeSwatch folder={folder} size={SWATCH_SIZE.sm} />
              <span className="flex-1">{copy.folders[folder]}</span>
              <span className="font-mono text-caption tabular-nums text-muted">
                {formatCount(count)}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 rounded-control bg-surface-3">
              <div
                className="h-1.5 rounded-control"
                style={{
                  width: `${Math.max(2, Math.round((count / total) * 100))}%`,
                  backgroundColor: `var(${FOLDER_STYLE[folder].token})`,
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Tile>
  )
}

function NoteListTile({
  title,
  nodes,
  meta,
  emptyText,
  onSelect,
}: {
  title: string
  nodes: GraphNode[]
  meta: (node: GraphNode) => string
  emptyText?: string
  onSelect: (id: string) => void
}) {
  return (
    <Tile title={title}>
      {nodes.length === 0 && emptyText ? (
        <p className="text-body text-muted">{emptyText}</p>
      ) : (
        <ul className="max-h-72 space-y-0.5 overflow-y-auto">
          {nodes.map((node) => (
            <li key={node.id}>
              <button
                type="button"
                onClick={() => onSelect(node.id)}
                className={ROW_BUTTON}
              >
                <ShapeSwatch folder={node.folder} size={SWATCH_SIZE.sm} />
                <span className={ROW_LABEL}>{node.title}</span>
                <span className="shrink-0 font-mono text-caption tabular-nums text-muted">
                  {meta(node)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Tile>
  )
}

function HowTile() {
  return (
    <Tile title={copy.datos.howTitle}>
      <p className="text-body-lg leading-relaxed text-muted">
        {copy.datos.howBody}
      </p>
      <div className="mt-3 rounded-card bg-surface-2 px-3 py-2 font-mono text-meta text-text">
        {copy.datos.generatedBy}
      </div>
    </Tile>
  )
}

/** Overview of the snapshot: totals, folders, outliers and how the graph is built. */
export function DataSection({
  data,
  onSelect,
}: {
  data: GraphData
  onSelect: (id: string) => void
}) {
  const isolated = useMemo(
    () =>
      data.nodes
        .filter((node) => node.degree === 0)
        .sort((a, b) => a.title.localeCompare(b.title)),
    [data.nodes],
  )
  const top = useMemo(
    () =>
      [...data.nodes]
        .sort((a, b) => b.degree - a.degree || a.title.localeCompare(b.title))
        .slice(0, 8),
    [data.nodes],
  )
  const recent = useMemo(
    () =>
      [...data.nodes]
        .sort((a, b) => b.mtime.localeCompare(a.mtime))
        .slice(0, 6),
    [data.nodes],
  )
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-6 sm:px-6">
      <header>
        <h1 className="text-h1 font-semibold text-text">{copy.nav.datos}</h1>
        <p className="mt-1 max-w-2xl text-body-lg text-muted">
          {copy.datos.lead}
        </p>
      </header>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <SummaryTile data={data} />
        <FoldersTile data={data} />
        <NoteListTile
          title={copy.datos.topTitle}
          nodes={top}
          meta={(node) => copy.detail.connectionsCount(node.degree)}
          onSelect={onSelect}
        />
        <NoteListTile
          title={copy.datos.isolatedTitle}
          nodes={isolated}
          meta={(node) => copy.folders[node.folder]}
          emptyText={copy.datos.isolatedEmpty}
          onSelect={onSelect}
        />
        <NoteListTile
          title={copy.datos.recentTitle}
          nodes={recent}
          meta={(node) => formatDate(node.mtime)}
          onSelect={onSelect}
        />
        <HowTile />
      </div>
    </section>
  )
}
