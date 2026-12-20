/** House token custom properties the canvas reads at draw time (no raw colours in code). */
export type PaletteToken =
  | '--bg'
  | '--surface'
  | '--surface-2'
  | '--surface-3'
  | '--border'
  | '--text'
  | '--text-muted'
  | '--accent'
  | '--on-accent'
  | '--success'
  | '--warning'
  | '--review'
  | '--danger'

export const PALETTE_TOKENS: PaletteToken[] = [
  '--bg',
  '--surface',
  '--surface-2',
  '--surface-3',
  '--border',
  '--text',
  '--text-muted',
  '--accent',
  '--on-accent',
  '--success',
  '--warning',
  '--review',
  '--danger',
]

export type Palette = Record<PaletteToken, string>

export function readPalette(): Palette {
  const styles = getComputedStyle(document.documentElement)
  const palette = {} as Palette
  for (const token of PALETTE_TOKENS) {
    palette[token] = styles.getPropertyValue(token).trim()
  }
  return palette
}

export function readFonts(): { ui: string; mono: string } {
  const styles = getComputedStyle(document.documentElement)
  const fallback = 'ui-sans-serif, system-ui, sans-serif'
  return {
    ui: styles.getPropertyValue('--font-ui').trim() || fallback,
    mono:
      styles.getPropertyValue('--font-code').trim() ||
      'ui-monospace, monospace',
  }
}
