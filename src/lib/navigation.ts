import { copy } from './copy'

export type SectionId = 'grafo' | 'notas' | 'actividad' | 'datos'

export interface NavItem {
  id: SectionId
  label: string
  group: 'explore' | 'overview'
}

/** Sections in sidebar order, grouped like the left menu. */
export const NAV_ITEMS: NavItem[] = [
  { id: 'grafo', label: copy.nav.grafo, group: 'explore' },
  { id: 'notas', label: copy.nav.notas, group: 'explore' },
  { id: 'actividad', label: copy.nav.actividad, group: 'overview' },
  { id: 'datos', label: copy.nav.datos, group: 'overview' },
]

export const NAV_GROUPS: { id: NavItem['group']; label: string }[] = [
  { id: 'explore', label: copy.nav.explore },
  { id: 'overview', label: copy.nav.overview },
]
