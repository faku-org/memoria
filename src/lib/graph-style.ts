import type { PaletteToken } from './graph-palette'
import type { EdgeKind, FolderKey } from './types'

export type ShapeKind =
  | 'hexagon'
  | 'square'
  | 'circle'
  | 'diamond'
  | 'triangle'
  | 'ring'
  | 'plus'

export interface FolderStyle {
  shape: ShapeKind
  /** CSS custom property of a house token (never a raw colour). */
  token: PaletteToken
  /** World-unit base radius at zoom 1; the canvas scales it with the camera. */
  radius: number
}

/** Order used by the legend, the filters and the data breakdown. */
export const FOLDER_ORDER: FolderKey[] = [
  'root',
  'topics',
  'areas',
  'projects',
  'people',
  'index',
  'imports',
]

/** One shape and one role per folder: the picture reads without colour. */
export const FOLDER_STYLE: Record<FolderKey, FolderStyle> = {
  root: { shape: 'hexagon', token: '--accent', radius: 11 },
  topics: { shape: 'circle', token: '--text', radius: 7.5 },
  areas: { shape: 'square', token: '--success', radius: 7 },
  projects: { shape: 'diamond', token: '--review', radius: 7.5 },
  people: { shape: 'triangle', token: '--warning', radius: 6.5 },
  index: { shape: 'ring', token: '--text-muted', radius: 6.5 },
  imports: { shape: 'plus', token: '--text-muted', radius: 4.6 },
}

export const EDGE_ORDER: EdgeKind[] = ['wiki', 'link', 'ref']

export interface EdgeStyle {
  token: PaletteToken
  width: number
  alpha: number
  dash: number[] | null
}

export const EDGE_STYLE: Record<EdgeKind, EdgeStyle> = {
  wiki: { token: '--accent', width: 1.4, alpha: 0.5, dash: null },
  link: { token: '--text-muted', width: 1.2, alpha: 0.46, dash: null },
  ref: { token: '--text-muted', width: 1.1, alpha: 0.36, dash: [3, 5] },
}

export function radiusOf(node: {
  folder: FolderKey
  degree: number
  hub: boolean
}): number {
  const style = FOLDER_STYLE[node.folder]
  const base = style.radius
  if (node.folder === 'imports') {
    return (
      base + Math.min(2, Math.sqrt(node.degree) * 0.8) + (node.hub ? 1.6 : 0)
    )
  }
  return base + Math.min(6, Math.sqrt(node.degree) * 1.4) + (node.hub ? 2.5 : 0)
}
