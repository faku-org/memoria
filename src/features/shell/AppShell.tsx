import { Chip } from '@wefaber/ui'
import { FileText, History, Layers2, Share2 } from 'runeicons-react'
import { ShapeSwatch } from '@/components/ShapeSwatch'
import { copy } from '@/lib/copy'
import { formatCount } from '@/lib/format'
import { NAV_GROUPS, NAV_ITEMS, type SectionId } from '@/lib/navigation'
import { ICON_SIZE, SWATCH_SIZE } from '@/lib/sizes'

const ICONS: Record<SectionId, typeof Share2> = {
  grafo: Share2,
  notas: FileText,
  actividad: History,
  datos: Layers2,
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <ShapeSwatch folder="root" size={SWATCH_SIZE.xl} />
      <span className="min-w-0">
        <span className="block text-h3 font-semibold leading-tight text-text">
          {copy.appName}
        </span>
        <span className="block font-mono text-caption text-muted">
          {copy.sidebar.hint}
        </span>
      </span>
    </div>
  )
}

/** Desktop left menu: groups and sections, one active at a time (house left-menu rule). */
export function Sidebar({
  section,
  onSection,
  notes,
  edges,
  source,
}: {
  section: SectionId
  onSection: (section: SectionId) => void
  notes: number
  edges: number
  source: string
}) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-border bg-surface px-3 py-4 md:flex">
      <div className="px-2">
        <Brand />
      </div>
      <nav aria-label={copy.sectionNav} className="mt-6 flex-1 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            <p className="px-2 pb-1 font-mono text-caption text-muted">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {NAV_ITEMS.filter((item) => item.group === group.id).map(
                (item) => {
                  const Icon = ICONS[item.id]
                  const active = section === item.id
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => onSection(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left text-body transition-colors duration-(--dur-fast) ${
                          active
                            ? 'bg-accent font-medium text-on-accent'
                            : 'text-muted hover:bg-text/8 hover:text-text'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="grid place-items-center"
                        >
                          <Icon size={ICON_SIZE.md} />
                        </span>
                        {item.label}
                      </button>
                    </li>
                  )
                },
              )}
            </ul>
          </div>
        ))}
      </nav>
      <footer className="space-y-1 px-2 font-mono text-caption text-muted">
        <p className="tabular-nums">
          {formatCount(notes)} notas · {formatCount(edges)} vínculos
        </p>
        <p className="truncate" title={source}>
          {copy.sidebar.local}: {source}
        </p>
      </footer>
    </aside>
  )
}

/** Phone header: brand and horizontal section tabs. */
export function MobileHeader({
  section,
  onSection,
}: {
  section: SectionId
  onSection: (section: SectionId) => void
}) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-surface px-4 md:hidden">
      <div className="shrink-0">
        <Brand />
      </div>
      <nav
        aria-label={copy.sectionNav}
        className="ml-auto flex min-w-0 items-center gap-1.5 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => (
          <Chip
            key={item.id}
            selected={section === item.id}
            aria-current={section === item.id ? 'page' : undefined}
            onClick={() => onSection(item.id)}
          >
            {item.label}
          </Chip>
        ))}
      </nav>
    </header>
  )
}
