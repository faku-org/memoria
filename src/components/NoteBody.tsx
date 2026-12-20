import { type Block, type Inline, parseMarkdown } from '@/lib/markdown'
import type { GraphNode } from '@/lib/types'

const LINK_BUTTON =
  'text-left text-accent underline decoration-dotted underline-offset-2 transition-colors duration-(--dur-fast) hover:decoration-solid'
const INLINE_CODE =
  'rounded-control bg-surface-2 px-1 py-0.5 font-mono text-meta text-text'

interface BodyContext {
  resolved: Record<string, string>
  onSelect: (id: string) => void
}

function isExternal(href: string): boolean {
  return /^(?:https?:|mailto:)/i.test(href)
}

function NoteLink({
  target,
  children,
  mono = false,
  onSelect,
}: {
  target: string
  children: string
  mono?: boolean
  onSelect: (id: string) => void
}) {
  return (
    <button
      type="button"
      className={`${LINK_BUTTON}${mono ? ' font-mono text-meta' : ''}`}
      onClick={() => onSelect(target)}
    >
      {children}
    </button>
  )
}

function InlineView({ inline, ctx }: { inline: Inline; ctx: BodyContext }) {
  if (inline.kind === 'text') return <>{inline.text}</>
  if (inline.kind === 'bold') {
    return <strong className="font-semibold text-text">{inline.text}</strong>
  }
  if (inline.kind === 'code') {
    const target = ctx.resolved[inline.text]
    return target ? (
      <NoteLink target={target} onSelect={ctx.onSelect} mono>
        {inline.text}
      </NoteLink>
    ) : (
      <code className={INLINE_CODE}>{inline.text}</code>
    )
  }
  if (inline.kind === 'wiki') {
    const target = ctx.resolved[inline.target]
    return target ? (
      <NoteLink target={target} onSelect={ctx.onSelect}>
        {inline.text}
      </NoteLink>
    ) : (
      <>{inline.text}</>
    )
  }
  const hrefKey = inline.href.split('#')[0] ?? ''
  const target = ctx.resolved[inline.href] ?? ctx.resolved[hrefKey]
  if (target) {
    return (
      <NoteLink target={target} onSelect={ctx.onSelect}>
        {inline.text}
      </NoteLink>
    )
  }
  if (isExternal(inline.href)) {
    return (
      <a
        href={inline.href}
        target="_blank"
        rel="noopener noreferrer"
        className={LINK_BUTTON}
      >
        {inline.text}
      </a>
    )
  }
  return <span className="text-muted">{inline.text}</span>
}

function Inlines({ inlines, ctx }: { inlines: Inline[]; ctx: BodyContext }) {
  return (
    <>
      {inlines.map((inline, index) => (
        <InlineView key={`${index}-${inline.kind}`} inline={inline} ctx={ctx} />
      ))}
    </>
  )
}

function ListBlock({
  block,
  ctx,
}: {
  block: Extract<Block, { kind: 'list' }>
  ctx: BodyContext
}) {
  const ListTag = block.ordered ? 'ol' : 'ul'
  return (
    <ListTag
      className={`space-y-1 pl-5 text-body-lg leading-relaxed text-text ${
        block.ordered ? 'list-decimal' : 'list-disc'
      }`}
    >
      {block.items.map((item, index) => (
        <li key={index}>
          <Inlines inlines={item} ctx={ctx} />
        </li>
      ))}
    </ListTag>
  )
}

function TableBlock({
  block,
  ctx,
}: {
  block: Extract<Block, { kind: 'table' }>
  ctx: BodyContext
}) {
  return (
    <div className="overflow-x-auto rounded-card border border-border">
      <table className="w-full border-collapse text-left text-body">
        <thead className="bg-surface-2">
          <tr>
            {block.header.map((cell, index) => (
              <th
                key={index}
                className="px-3 py-1.5 font-mono text-meta font-medium text-muted"
              >
                <Inlines inlines={cell} ctx={ctx} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t border-border">
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className="px-3 py-1.5 align-top text-body text-text"
                >
                  <Inlines inlines={cell} ctx={ctx} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function CodeBlock({ block }: { block: Extract<Block, { kind: 'code' }> }) {
  return (
    <pre className="overflow-x-auto rounded-card border border-border bg-bg p-3 font-mono text-meta leading-relaxed text-text">
      <code>{block.text}</code>
    </pre>
  )
}

function TextBlock({
  block,
  ctx,
}: {
  block: Extract<Block, { kind: 'heading' | 'paragraph' | 'quote' }>
  ctx: BodyContext
}) {
  if (block.kind === 'heading') {
    const Tag = block.level <= 2 ? 'h3' : 'h4'
    const className =
      block.level <= 2
        ? 'mt-5 mb-1.5 text-h3 font-semibold text-text first:mt-0'
        : 'mt-4 mb-1 text-body-lg font-semibold text-text first:mt-0'
    return (
      <Tag className={className}>
        <Inlines inlines={block.inlines} ctx={ctx} />
      </Tag>
    )
  }
  if (block.kind === 'paragraph') {
    return (
      <p className="text-body-lg leading-relaxed text-text">
        <Inlines inlines={block.inlines} ctx={ctx} />
      </p>
    )
  }
  return (
    <blockquote className="border-l-2 border-border pl-3 text-body-lg leading-relaxed text-muted">
      <Inlines inlines={block.inlines} ctx={ctx} />
    </blockquote>
  )
}

function BlockView({ block, ctx }: { block: Block; ctx: BodyContext }) {
  switch (block.kind) {
    case 'list':
      return <ListBlock block={block} ctx={ctx} />
    case 'table':
      return <TableBlock block={block} ctx={ctx} />
    case 'code':
      return <CodeBlock block={block} />
    case 'rule':
      return <hr className="my-4 border-border" />
    default:
      return <TextBlock block={block} ctx={ctx} />
  }
}

/** Renders a note body: internal links and `.md` references jump to their note. */
export function NoteBody({
  node,
  onSelect,
}: {
  node: GraphNode
  onSelect: (id: string) => void
}) {
  const blocks = parseMarkdown(node.body)
  if (blocks.length === 0) {
    return (
      <p className="text-body-lg text-muted">Esta nota no tiene contenido.</p>
    )
  }
  const ctx: BodyContext = { resolved: node.resolvedLinks, onSelect }
  return (
    <div className="space-y-3">
      {blocks.map((block, index) => (
        <BlockView key={index} block={block} ctx={ctx} />
      ))}
    </div>
  )
}
