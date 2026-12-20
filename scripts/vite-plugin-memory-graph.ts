import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { buildGraph } from './memory-graph.ts'

const DEFAULT_MEMORY_DIR = 'C:/Users/Father/memory'

/**
 * Serves `/graph.json` from the local memory folder.
 * - Dev: scans on every request (cache-control: no-store) and reloads the page when a note changes.
 * - Build: emits `dist/graph.json` when the folder exists; CI builds without it skip the asset and
 *   the app shows its "no se pudo cargar" state with instructions.
 */
export function memoryGraph(options: { root?: string } = {}): Plugin {
  const dir = resolve(
    options.root ?? process.env.MEMORY_DIR ?? DEFAULT_MEMORY_DIR,
  )
  let snapshot: string | null = null

  const scan = (): string => {
    snapshot = JSON.stringify(buildGraph(dir))
    return snapshot
  }

  const inside = (file: string): boolean => {
    const norm = resolve(file).replace(/\\/g, '/').toLowerCase()
    const base = dir.replace(/\\/g, '/').toLowerCase()
    return norm.startsWith(`${base}/`) && norm.endsWith('.md')
  }

  return {
    name: 'memoria-graph',
    configureServer(server) {
      server.middlewares.use('/graph.json', (_req, res) => {
        if (!existsSync(dir)) {
          res.statusCode = 404
          res.setHeader('content-type', 'application/json; charset=utf-8')
          res.end(
            JSON.stringify({
              error: `La carpeta de memoria no existe: ${dir}`,
            }),
          )
          return
        }
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        res.end(scan())
      })
      server.watcher.add(dir)
      const reload = (file: string) => {
        if (inside(file)) server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('change', reload)
      server.watcher.on('add', reload)
      server.watcher.on('unlink', reload)
    },
    buildStart() {
      snapshot = existsSync(dir) ? scan() : null
    },
    generateBundle() {
      if (!snapshot) return
      this.emitFile({
        type: 'asset',
        fileName: 'graph.json',
        source: snapshot,
      })
    },
  }
}
