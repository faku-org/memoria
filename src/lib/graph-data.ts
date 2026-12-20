import type { GraphData } from './types'

/** Loads the snapshot served by the Vite plugin (`/graph.json`). */
export async function loadGraph(): Promise<GraphData> {
  let response: Response
  try {
    response = await fetch(`${import.meta.env.BASE_URL}graph.json`, {
      cache: 'no-store',
    })
  } catch {
    throw new Error(
      'No hay conexión con el servidor local. Recargá la página o corré bun dev.',
    )
  }
  if (!response.ok) {
    let detail = `HTTP ${response.status}`
    try {
      const payload = (await response.json()) as { error?: unknown }
      if (typeof payload.error === 'string') detail = payload.error
    } catch {
      // Non-JSON error body: keep the HTTP status.
    }
    throw new Error(detail)
  }
  const data = (await response.json()) as GraphData
  if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    throw new Error(
      'El snapshot no tiene el formato esperado. Corré bun run graph y recargá.',
    )
  }
  return data
}
