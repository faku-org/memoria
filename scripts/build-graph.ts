/** Optional CLI: writes the graph snapshot to a JSON file (default `public/graph.json`). */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildGraph } from './memory-graph.ts'

const args = process.argv.slice(2)
const getArg = (flag: string, fallback: string): string => {
  const index = args.indexOf(flag)
  return index >= 0 && args[index + 1] ? (args[index + 1] as string) : fallback
}

const root = getArg(
  '--root',
  process.env.MEMORY_DIR ?? 'C:/Users/Father/memory',
)
const out = resolve(getArg('--out', 'public/graph.json'))
const started = performance.now()
const data = buildGraph(root)
const payload = JSON.stringify(data)
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, payload, 'utf8')
const ms = Math.round(performance.now() - started)
console.log(
  `memoria: ${data.nodes.length} notas, ${data.edges.length} vínculos, ${data.activity.length} entradas de actividad, ${(payload.length / 1024).toFixed(0)} KB en ${ms} ms -> ${out}`,
)
