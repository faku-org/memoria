import { useCallback, useMemo, useState } from 'react'
import { filterGraph, type GraphIndex, searchNodes } from '@/lib/graph-model'
import type { EdgeKind, FolderKey, GraphData } from '@/lib/types'

function toggleIn<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

function countFolders(data: GraphData): Record<FolderKey, number> {
  const counts: Record<FolderKey, number> = {
    root: 0,
    topics: 0,
    areas: 0,
    projects: 0,
    people: 0,
    index: 0,
    imports: 0,
  }
  for (const node of data.nodes) counts[node.folder] += 1
  return counts
}

/** Filter state and derived views for the graph section (folders, edge kinds, search). */
export function useGraphFilters(data: GraphData, index: GraphIndex) {
  const [hiddenFolders, setHiddenFolders] = useState<ReadonlySet<FolderKey>>(
    new Set(),
  )
  const [hiddenKinds, setHiddenKinds] = useState<ReadonlySet<EdgeKind>>(
    new Set(),
  )
  const [query, setQuery] = useState('')
  const counts = useMemo(() => countFolders(data), [data])

  const view = useMemo(
    () => filterGraph(index, hiddenFolders, hiddenKinds),
    [index, hiddenFolders, hiddenKinds],
  )
  const visibleNodes = useMemo(
    () => data.nodes.filter((node) => view.nodeIds.has(node.id)),
    [data.nodes, view],
  )
  const search = useMemo(() => searchNodes(index, query), [index, query])
  const hasQuery = query.trim().length > 0
  const results = useMemo(
    () => (hasQuery ? search.ids.filter((id) => view.nodeIds.has(id)) : []),
    [hasQuery, search, view],
  )
  const matches = useMemo(
    () => (hasQuery ? new Set(results) : null),
    [hasQuery, results],
  )

  const toggleFolder = useCallback((folder: FolderKey) => {
    setHiddenFolders((current) => toggleIn(current, folder))
  }, [])
  const toggleKind = useCallback((kind: EdgeKind) => {
    setHiddenKinds((current) => toggleIn(current, kind))
  }, [])
  const resetFilters = useCallback(() => {
    setHiddenFolders(new Set())
    setHiddenKinds(new Set())
  }, [])

  return {
    query,
    setQuery,
    counts,
    hiddenFolders,
    hiddenKinds,
    toggleFolder,
    toggleKind,
    view,
    visibleNodes,
    results,
    matches,
    resetFilters,
  }
}
