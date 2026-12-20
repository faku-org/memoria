import { Button, EmptyState, IconButton } from '@wefaber/ui'
import { Copy, Cross, Share2 } from 'runeicons-react'
import { useEffect, useRef, useState } from 'react'
import { copy } from '@/lib/copy'
import { formatDate } from '@/lib/format'
import { SWATCH_SIZE } from '@/lib/sizes'
import { ROW_BUTTON, ROW_LABEL } from '@/lib/styles'
import type { GraphIndex, NeighborRef } from '@/lib/graph-model'
import type { GraphNode } from '@/lib/types'
import { NoteBody } from './NoteBody'
import { ShapeSwatch } from './ShapeSwatch'

interface DetailProps {
  node: GraphNode
  index: GraphIndex
  onClose: () => void
  onSelect: (id: string) => void
}

function ConnectionRow({
  refItem,
  index,
  onSelect,
}: {
  refItem: NeighborRef
  index: GraphIndex
  onSelect: (id: string) => void
}) {
  const target = index.nodes.get(refItem.id)
  if (!target) return null
  return (
    <button
      type="button"
      onClick={() => onSelect(target.id)}
      className={ROW_BUTTON}
    >
      <ShapeSwatch folder={target.folder} size={SWATCH_SIZE.sm} />
      <span className={ROW_LABEL}>{target.title}</span>
      <span className="shrink-0 font-mono text-caption text-muted">
        {copy.detail.kindList(refItem.kinds)}
      </span>
    </button>
  )
}

function ConnectionGroup({
  title,
  items,
  index,
  onSelect,
}: {
  title: string
  items: NeighborRef[]
  index: GraphIndex
  onSelect: (id: string) => void
}) {
  if (items.length === 0) return null
  return (
    <div>
      <h3 className="px-2 pb-1 font-mono text-caption text-muted">
        {title} · {items.length}
      </h3>
      <div className="space-y-0.5">
        {items.map((item) => (
          <ConnectionRow
            key={item.id}
            refItem={item}
            index={index}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  )
}

function Connections({
  node,
  index,
  onSelect,
}: {
  node: GraphNode
  index: GraphIndex
  onSelect: (id: string) => void
}) {
  const outgoing = index.out.get(node.id) ?? []
  const incoming = index.in.get(node.id) ?? []
  return (
    <section className="shrink-0 border-t border-border px-3 py-3">
      <div className="mb-1.5 flex items-center justify-between gap-2 px-2">
        <h2 className="text-meta font-semibold text-text">
          {copy.detail.connections}
        </h2>
        <span className="font-mono text-caption tabular-nums text-muted">
          {copy.detail.connectionsCount(outgoing.length + incoming.length)}
        </span>
      </div>
      {outgoing.length + incoming.length === 0 ? (
        <p className="px-2 text-body text-muted">{copy.detail.noConnections}</p>
      ) : (
        <div className="max-h-52 space-y-2 overflow-y-auto">
          <ConnectionGroup
            title={copy.detail.outgoing}
            items={outgoing}
            index={index}
            onSelect={onSelect}
          />
          <ConnectionGroup
            title={copy.detail.incoming}
            items={incoming}
            index={index}
            onSelect={onSelect}
          />
        </div>
      )}
    </section>
  )
}

function CopyPathButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )
  const copyPath = async () => {
    try {
      await navigator.clipboard.writeText(path)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }
  return (
    <>
      <Button size="md" onClick={copyPath}>
        <span aria-hidden="true" className="grid place-items-center">
          <Copy size={14} />
        </span>
        {copied ? copy.detail.copied : copy.detail.copyPath}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? copy.detail.copied : ''}
      </span>
    </>
  )
}

function DetailHeader({
  node,
  onClose,
  inGraph,
  onGoToGraph,
}: {
  node: GraphNode
  onClose: () => void
  inGraph: boolean
  onGoToGraph: () => void
}) {
  return (
    <header className="flex items-start gap-3 px-4 pb-3 pt-4">
      <span className="mt-1.5 grid shrink-0 place-items-center">
        <ShapeSwatch folder={node.folder} size={SWATCH_SIZE.lg} />
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="text-h2 font-semibold leading-tight break-words text-text">
          {node.title}
        </h1>
        <p className="mt-1 text-body text-muted">{node.description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-caption text-muted">
          <span>{copy.folders[node.folder]}</span>
          <span className="tabular-nums">
            {copy.detail.connectionsCount(node.degree)}
          </span>
          {node.updated ? (
            <span className="tabular-nums">
              {copy.detail.updated(formatDate(node.updated))}
            </span>
          ) : null}
          <span className="break-all">{node.id}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {inGraph ? null : (
            <Button variant="primary" size="md" onClick={onGoToGraph}>
              <span aria-hidden="true" className="grid place-items-center">
                <Share2 size={14} />
              </span>
              {copy.detail.goToGraph}
            </Button>
          )}
          <CopyPathButton path={node.id} />
        </div>
      </div>
      <IconButton
        label={copy.detail.close}
        icon={<Cross size={16} />}
        onClick={onClose}
      />
    </header>
  )
}

/** Docked content of the selected note: header, connections and the rendered body. */
export function NoteDetail({
  node,
  index,
  onClose,
  onSelect,
  inGraph,
  onGoToGraph,
}: DetailProps & {
  inGraph: boolean
  onGoToGraph: () => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-panel border border-border bg-surface text-text shadow-float">
      <DetailHeader
        node={node}
        onClose={onClose}
        inGraph={inGraph}
        onGoToGraph={onGoToGraph}
      />
      <div className="min-h-0 flex-1 overflow-y-auto">
        <Connections node={node} index={index} onSelect={onSelect} />
        <section className="border-t border-border px-4 py-4">
          <h2 className="mb-2 text-meta font-semibold text-text">
            {copy.detail.content}
          </h2>
          {node.body ? (
            <NoteBody node={node} onSelect={onSelect} />
          ) : (
            <EmptyState>{copy.detail.emptyBody}</EmptyState>
          )}
        </section>
      </div>
    </div>
  )
}
