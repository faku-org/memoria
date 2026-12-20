/** Tiny markdown parser for note bodies: headings, paragraphs, lists, code, quotes, rules and tables. */
export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'link'; text: string; href: string }
  | { kind: 'wiki'; text: string; target: string }

export type Block =
  | { kind: 'heading'; level: number; inlines: Inline[] }
  | { kind: 'paragraph'; inlines: Inline[] }
  | { kind: 'list'; ordered: boolean; items: Inline[][] }
  | { kind: 'code'; lang: string; text: string }
  | { kind: 'quote'; inlines: Inline[] }
  | { kind: 'rule' }
  | { kind: 'table'; header: Inline[][]; rows: Inline[][][] }

const INLINE_RE =
  /(`[^`\n]+`)|(\[\[[^\]\n]+\]\])|(\[[^\]\n]*\]\([^)\s]+(?:\s+"[^"]*")?\))|(\*\*[^*\n]+\*\*)/g

function inlineFromMatch(match: string): Inline {
  if (match.startsWith('`')) return { kind: 'code', text: match.slice(1, -1) }
  if (match.startsWith('[[')) {
    const inner = match.slice(2, -2)
    const [target = '', label] = inner.split('|')
    return {
      kind: 'wiki',
      text: (label ?? target).trim(),
      target: target.trim(),
    }
  }
  if (match.startsWith('[') && match.includes('](')) {
    const close = match.indexOf('](')
    const label = match.slice(1, close)
    const rawHref = match.slice(close + 2, -1).trim()
    const href = rawHref.replace(/\s+"[^"]*"$/, '').replace(/^<|>$/g, '')
    return { kind: 'link', text: label || href, href }
  }
  return { kind: 'bold', text: match.slice(2, -2) }
}

export function parseInline(text: string): Inline[] {
  const out: Inline[] = []
  let last = 0
  for (const match of text.matchAll(INLINE_RE)) {
    const index = match.index ?? 0
    if (index > last) out.push({ kind: 'text', text: text.slice(last, index) })
    out.push(inlineFromMatch(match[0]))
    last = index + match[0].length
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) })
  return out
}

const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const RULE_RE = /^(?:[-*_]\s*){3,}$/
const TABLE_SEPARATOR_RE = /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/

function isFence(trimmed: string): boolean {
  return trimmed.startsWith('```') || trimmed.startsWith('~~~')
}

function isTableStart(lines: string[], index: number): boolean {
  const line = lines[index]
  const next = lines[index + 1]
  return (
    line !== undefined &&
    next !== undefined &&
    line.trim().startsWith('|') &&
    TABLE_SEPARATOR_RE.test(next)
  )
}

function startsBlock(lines: string[], index: number): boolean {
  const trimmed = (lines[index] ?? '').trim()
  return (
    isFence(trimmed) ||
    HEADING_RE.test(trimmed) ||
    RULE_RE.test(trimmed) ||
    trimmed.startsWith('>') ||
    LIST_RE.test(lines[index] ?? '') ||
    isTableStart(lines, index)
  )
}

function takeCode(
  lines: string[],
  start: number,
): { block: Block; next: number } {
  const fence = lines[start]!.trim().slice(0, 3)
  const lang = lines[start]!.trim().slice(3).trim()
  const body: string[] = []
  let index = start + 1
  while (index < lines.length && !lines[index]!.trim().startsWith(fence)) {
    body.push(lines[index]!)
    index++
  }
  return {
    block: { kind: 'code', lang, text: body.join('\n') },
    next: index + 1,
  }
}

function takeList(
  lines: string[],
  start: number,
): { block: Block; next: number } {
  const items: Inline[][] = []
  let ordered = false
  let index = start
  while (index < lines.length) {
    const match = LIST_RE.exec(lines[index]!)
    if (!match) break
    if (index === start) ordered = /^\d/.test(match[2] ?? '')
    items.push(parseInline(match[3] ?? ''))
    index++
  }
  return { block: { kind: 'list', ordered, items }, next: index }
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())
}

function takeTable(
  lines: string[],
  start: number,
): { block: Block; next: number } {
  const header = splitRow(lines[start]!).map(parseInline)
  const rows: Inline[][][] = []
  let index = start + 2
  while (index < lines.length && lines[index]!.trim().startsWith('|')) {
    rows.push(splitRow(lines[index]!).map(parseInline))
    index++
  }
  return { block: { kind: 'table', header, rows }, next: index }
}

function takeQuote(
  lines: string[],
  start: number,
): { block: Block; next: number } {
  const parts: string[] = []
  let index = start
  while (index < lines.length && lines[index]!.trim().startsWith('>')) {
    parts.push(lines[index]!.trim().replace(/^>\s?/, ''))
    index++
  }
  return {
    block: { kind: 'quote', inlines: parseInline(parts.join(' ')) },
    next: index,
  }
}

/** One non-paragraph block starting at `start`, or null when the line is paragraph text. */
function takeBlock(
  lines: string[],
  start: number,
): { block: Block; next: number } | null {
  const line = lines[start]!
  const trimmed = line.trim()
  if (isFence(trimmed)) return takeCode(lines, start)
  const heading = HEADING_RE.exec(trimmed)
  if (heading) {
    return {
      block: {
        kind: 'heading',
        level: heading[1]!.length,
        inlines: parseInline(heading[2] ?? ''),
      },
      next: start + 1,
    }
  }
  if (RULE_RE.test(trimmed) && !LIST_RE.test(line)) {
    return { block: { kind: 'rule' }, next: start + 1 }
  }
  if (isTableStart(lines, start)) return takeTable(lines, start)
  if (LIST_RE.test(line)) return takeList(lines, start)
  if (trimmed.startsWith('>')) return takeQuote(lines, start)
  return null
}

function takeParagraph(
  lines: string[],
  start: number,
): { block: Block; next: number } {
  const paragraph: string[] = [lines[start]!.trim()]
  let index = start + 1
  while (index < lines.length) {
    const nextTrimmed = lines[index]!.trim()
    if (!nextTrimmed || startsBlock(lines, index)) break
    paragraph.push(nextTrimmed)
    index++
  }
  return {
    block: { kind: 'paragraph', inlines: parseInline(paragraph.join(' ')) },
    next: index,
  }
}

export function parseMarkdown(body: string): Block[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let index = 0
  while (index < lines.length) {
    if (!lines[index]!.trim()) {
      index++
      continue
    }
    const taken = takeBlock(lines, index) ?? takeParagraph(lines, index)
    blocks.push(taken.block)
    index = taken.next
  }
  return blocks
}
