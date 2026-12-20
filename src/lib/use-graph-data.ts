import { useCallback, useEffect, useState } from 'react'
import { loadGraph } from './graph-data'
import type { GraphData } from './types'

/** Loads the graph snapshot and exposes retry for the error screen. */
export function useGraphData(): {
  data: GraphData | null
  error: string | null
  retry: () => void
} {
  const [data, setData] = useState<GraphData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let alive = true
    loadGraph()
      .then((next) => {
        if (!alive) return
        setData(next)
        setError(null)
      })
      .catch((cause: unknown) => {
        if (!alive) return
        setError(cause instanceof Error ? cause.message : 'Error inesperado')
      })
    return () => {
      alive = false
    }
  }, [attempt])

  const retry = useCallback(() => {
    setError(null)
    setAttempt((value) => value + 1)
  }, [])

  return { data, error, retry }
}
