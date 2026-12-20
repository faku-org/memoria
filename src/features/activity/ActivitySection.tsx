import { Button, Chip, EmptyState } from '@wefaber/ui'
import { useMemo, useState } from 'react'
import { groupActivity } from '@/lib/activity'
import { copy } from '@/lib/copy'
import { formatDate } from '@/lib/format'
import type { GraphIndex } from '@/lib/graph-model'
import type { ActivityEntry, GraphData } from '@/lib/types'

const PAGE_SIZE = 40

function EntryRow({
  entry,
  index,
  onSelect,
}: {
  entry: ActivityEntry
  index: GraphIndex
  onSelect: (id: string) => void
}) {
  const refs = entry.refs
    .map((id) => index.nodes.get(id))
    .filter((node): node is NonNullable<typeof node> => Boolean(node))
  return (
    <li className="rounded-card border border-border bg-surface px-3.5 py-2.5">
      <p className="text-body-lg break-words text-text">{entry.text}</p>
      {refs.length > 0 ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 font-mono text-caption text-muted">
            {copy.actividad.refsLabel}
          </span>
          {refs.map((node) => (
            <Chip
              key={node.id}
              selected={false}
              onClick={() => onSelect(node.id)}
            >
              {node.title}
            </Chip>
          ))}
        </div>
      ) : null}
    </li>
  )
}

/** Timeline of `log.md`: newest entries first, grouped by date, with links to mentioned notes. */
export function ActivitySection({
  data,
  index,
  onSelect,
}: {
  data: GraphData
  index: GraphIndex
  onSelect: (id: string) => void
}) {
  const [limit, setLimit] = useState(PAGE_SIZE)
  const total = data.activity.length
  const groups = useMemo(
    () => groupActivity(data.activity.slice(0, limit)),
    [data.activity, limit],
  )
  const remaining = total - Math.min(limit, total)
  return (
    <section className="mx-auto w-full max-w-5xl px-5 py-6 sm:px-6">
      <header>
        <h1 className="text-h1 font-semibold text-text">
          {copy.nav.actividad}
        </h1>
        <p className="mt-1 max-w-2xl text-body-lg text-muted">
          {copy.actividad.lead(total)}
        </p>
      </header>
      {total === 0 ? (
        <EmptyState className="mt-4">{copy.actividad.empty}</EmptyState>
      ) : (
        <div className="mt-5 space-y-5">
          {groups.map((group) => (
            <section key={group.date}>
              <h2 className="font-mono text-meta font-medium tabular-nums text-muted">
                {formatDate(group.date)}
              </h2>
              <ul className="mt-2 space-y-1.5">
                {group.entries.map((entry, position) => (
                  <EntryRow
                    key={`${group.date}-${position}`}
                    entry={entry}
                    index={index}
                    onSelect={onSelect}
                  />
                ))}
              </ul>
            </section>
          ))}
          {remaining > 0 ? (
            <div className="pt-1">
              <Button
                size="md"
                variant="secondary"
                onClick={() => setLimit((current) => current + PAGE_SIZE)}
              >
                {copy.actividad.more(Math.min(PAGE_SIZE, remaining))}
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </section>
  )
}
