import { svgShapePath } from '@/lib/graph-shape'
import { FOLDER_STYLE } from '@/lib/graph-style'
import type { FolderKey } from '@/lib/types'

/** The folder's shape, in its role colour by default (`color="currentColor"` to inherit the parent). */
export function ShapeSwatch({
  folder,
  size = 12,
  color,
  className = '',
}: {
  folder: FolderKey
  size?: number
  color?: string
  className?: string
}) {
  const style = FOLDER_STYLE[folder]
  const ring = style.shape === 'ring'
  return (
    <svg
      width={size}
      height={size}
      viewBox="-13 -13 26 26"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      style={{ color: color ?? `var(${style.token})` }}
    >
      <path
        d={svgShapePath(style.shape, 9.5)}
        fill={ring ? 'none' : 'currentColor'}
        stroke={ring ? 'currentColor' : 'none'}
        strokeWidth={ring ? 2.2 : 0}
      />
    </svg>
  )
}
