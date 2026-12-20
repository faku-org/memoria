import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { buildGraph } from './memory-graph.ts'

let root = ''

function writeNote(id: string, content: string): void {
  const abs = join(root, id)
  mkdirSync(join(abs, '..'), { recursive: true })
  writeFileSync(abs, content, 'utf8')
}

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'memoria-graph-'))
  writeNote(
    'memory.md',
    [
      '---',
      'name: "memory"',
      'description: "Índice raíz"',
      'updated: "2026-12-20"',
      '---',
      '',
      '# Memory',
      '',
      '- [Temas](topics/harness.md)',
      '- [Wiki](areas/ad-astra)',
      '- `index/repos.md`',
      '- External [web](https://example.com) and missing [nope](topics/missing.md)',
    ].join('\n'),
  )
  writeNote(
    'topics/harness.md',
    [
      '---',
      'name: "harness"',
      'description: "Cómo carga la memoria"',
      '---',
      '',
      'Ver [[ad-astra|Ad Astra]] y `memory.md`.',
      '',
      '```md',
      '[ignored](totally-not-a-file.md)',
      '```',
    ].join('\n'),
  )
  writeNote(
    'areas/ad-astra.md',
    [
      '---',
      'name: "ad-astra"',
      'description: "Servidor FiveM"',
      '---',
      '',
      '- Proyecto activo',
      '- Volver a [[harness#uso|uso]] y [raíz](../memory.md)',
    ].join('\n'),
  )
  writeNote('index/repos.md', '# Repos\n\nÍndice de repositorios locales.\n')
  writeNote(
    'imports/claude-projects-memory/E--Proyectos-faku-org-jobit/MEMORY.md',
    'Notas importadas del proyecto.\n\nVer `guide.md`.\n',
  )
  writeNote(
    'imports/claude-projects-memory/E--Proyectos-faku-org-jobit/guide.md',
    '---\nname: "guide"\n---\n\nGuía del proyecto.\n',
  )
  writeNote(
    'imports/claude-projects-memory/E--Proyectos-faku-org-voice/MEMORY.md',
    'Otro proyecto, sin links.\n',
  )
  writeNote('people/faku.md', 'Sin vínculos por ahora.\n')
  writeNote(
    'projects/uno/overview.md',
    '---\nname: "overview"\n---\n\nResumen del proyecto uno.\n',
  )
  writeNote(
    'projects/dos/overview.md',
    '---\nname: "overview"\n---\n\nResumen del proyecto dos.\n',
  )
  writeNote(
    'log.md',
    [
      '# Memory log',
      '',
      'Append one line per edit: `- YYYY-MM-DD: <file> — <what changed>`.',
      '- 2026-12-18: added `topics/harness.md` and updated `areas/ad-astra.md`.',
      '- 2026-12-20: new `index/repos.md`; ver [x](missing.md).',
    ].join('\n'),
  )
})

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
})

function graph() {
  return buildGraph(root, { generatedAt: '2026-12-20T00:00:00.000Z' })
}

describe('buildGraph', () => {
  test('reads notes, frontmatter, folders and groups', () => {
    const data = graph()
    expect(data.nodes).toHaveLength(11)
    const memory = data.nodes.find((n) => n.id === 'memory.md')
    expect(memory?.title).toBe('memory')
    expect(memory?.description).toBe('Índice raíz')
    expect(memory?.updated).toBe('2026-12-20')
    expect(memory?.folder).toBe('root')
    expect(memory?.group).toBe('main')
    expect(memory?.hub).toBe(true)
    const ad = data.nodes.find((n) => n.id === 'areas/ad-astra.md')
    expect(ad?.folder).toBe('areas')
    expect(ad?.description).toBe('Servidor FiveM')
    const repos = data.nodes.find((n) => n.id === 'index/repos.md')
    expect(repos?.title).toBe('Repos')
    expect(repos?.hasFrontmatter).toBe(false)
    expect(repos?.description).toBe('Índice de repositorios locales.')
    const jobit = data.nodes.find(
      (n) =>
        n.id ===
        'imports/claude-projects-memory/E--Proyectos-faku-org-jobit/MEMORY.md',
    )
    expect(jobit?.title).toBe('faku-org-jobit · MEMORY')
    expect(jobit?.folder).toBe('imports')
    expect(jobit?.group).toBe('imports/E--Proyectos-faku-org-jobit')
    expect(jobit?.groupLabel).toBe('faku-org-jobit')
    expect(jobit?.hub).toBe(true)
  })

  test('qualifies duplicate note titles with their parent folder', () => {
    const data = graph()
    const uno = data.nodes.find((n) => n.id === 'projects/uno/overview.md')
    const dos = data.nodes.find((n) => n.id === 'projects/dos/overview.md')
    expect(uno?.title).toBe('uno · overview')
    expect(dos?.title).toBe('dos · overview')
  })

  test('resolves markdown links, wikilinks and backtick refs', () => {
    const data = graph()
    const edges = data.edges
    const between = (from: string, to: string) =>
      edges.find((e) => e.from === from && e.to === to)
    expect(between('memory.md', 'topics/harness.md')?.kinds).toEqual(['link'])
    expect(between('memory.md', 'areas/ad-astra.md')?.kinds).toEqual(['link'])
    expect(between('memory.md', 'index/repos.md')?.kinds).toEqual(['ref'])
    expect(between('memory.md', 'topics/missing.md')).toBeUndefined()
    expect(between('topics/harness.md', 'areas/ad-astra.md')?.kinds).toEqual([
      'wiki',
    ])
    expect(between('topics/harness.md', 'memory.md')?.kinds).toEqual(['ref'])
    expect(
      between('topics/harness.md', 'totally-not-a-file.md'),
    ).toBeUndefined()
    expect(between('areas/ad-astra.md', 'topics/harness.md')?.kinds).toEqual([
      'wiki',
    ])
    expect(between('areas/ad-astra.md', 'memory.md')?.kinds).toEqual(['link'])
    expect(
      between(
        'imports/claude-projects-memory/E--Proyectos-faku-org-jobit/MEMORY.md',
        'imports/claude-projects-memory/E--Proyectos-faku-org-jobit/guide.md',
      )?.kinds,
    ).toEqual(['ref'])
  })

  test('merges repeated links into one edge with weight and kinds', () => {
    const mergedRoot = mkdtempSync(join(tmpdir(), 'memoria-merge-'))
    try {
      writeFileSync(
        join(mergedRoot, 'a.md'),
        '[b](b.md) [[b]] `b.md`\n',
        'utf8',
      )
      writeFileSync(join(mergedRoot, 'b.md'), 'Solo b.\n', 'utf8')
      const data = buildGraph(mergedRoot)
      expect(data.edges).toHaveLength(1)
      const edge = data.edges[0]
      expect(edge?.weight).toBe(3)
      expect(edge?.kinds).toEqual(['wiki', 'link', 'ref'])
      expect(data.nodes.find((n) => n.id === 'a.md')?.degree).toBe(1)
      expect(data.nodes.find((n) => n.id === 'b.md')?.degree).toBe(1)
    } finally {
      rmSync(mergedRoot, { recursive: true, force: true })
    }
  })

  test('keeps raw resolved links for the markdown renderer', () => {
    const data = graph()
    const harness = data.nodes.find((n) => n.id === 'topics/harness.md')
    expect(harness?.resolvedLinks['ad-astra']).toBe('areas/ad-astra.md')
    expect(harness?.resolvedLinks['memory.md']).toBe('memory.md')
    const memory = data.nodes.find((n) => n.id === 'memory.md')
    expect(memory?.resolvedLinks['topics/harness.md']).toBe('topics/harness.md')
    expect(memory?.resolvedLinks['https://example.com']).toBeUndefined()
  })

  test('ignores self links and records degrees', () => {
    const selfRoot = mkdtempSync(join(tmpdir(), 'memoria-self-'))
    try {
      writeFileSync(join(selfRoot, 'a.md'), '[yo](a.md)\n', 'utf8')
      const data = buildGraph(selfRoot)
      expect(data.edges).toHaveLength(0)
      expect(data.nodes[0]?.degree).toBe(0)
    } finally {
      rmSync(selfRoot, { recursive: true, force: true })
    }
  })

  test('parses activity entries newest first and resolves their refs', () => {
    const data = graph()
    expect(data.activity).toHaveLength(2)
    expect(data.activity[0]?.date).toBe('2026-12-20')
    expect(data.activity[0]?.refs).toEqual(['index/repos.md'])
    expect(data.activity[1]?.date).toBe('2026-12-18')
    expect(data.activity[1]?.refs).toEqual([
      'areas/ad-astra.md',
      'topics/harness.md',
    ])
  })

  test('fail with a clear error when the folder is missing', () => {
    expect(() => buildGraph(join(root, 'does-not-exist'))).toThrow(
      /La carpeta de memoria no existe/,
    )
  })
})
