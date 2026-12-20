import {
  forwardRef,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'
import { copy } from '@/lib/copy'
import type { Point } from '@/lib/graph-camera'
import type { GraphEdge, GraphNode } from '@/lib/types'
import {
  GraphController,
  type HoverInfo,
  type GraphScene,
} from './graph-controller'

export interface CanvasHandle {
  zoomBy: (factor: number) => void
  fitVisible: () => void
}

export interface CanvasProps {
  nodes: GraphNode[]
  edges: GraphEdge[]
  positions: Map<string, Point>
  adjacency: Map<string, string[]>
  matches: Set<string> | null
  selectedId: string | null
  dockInset: number
  label: string
  onSelect: (id: string | null) => void
}

function localPoint(event: ReactPointerEvent<HTMLCanvasElement>): {
  x: number
  y: number
} {
  const rect = event.currentTarget.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

/** The force graph on a canvas; logic lives in `GraphController`, this wires events and the tooltip. */
export const GraphCanvas = forwardRef<CanvasHandle, CanvasProps>(
  function GraphCanvas(props, ref) {
    const wrapRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const controllerRef = useRef<GraphController | null>(null)
    const [hover, setHover] = useState<HoverInfo | null>(null)

    useEffect(() => {
      const canvas = canvasRef.current
      const wrap = wrapRef.current
      if (!canvas || !wrap) return
      const controller = new GraphController(setHover)
      controllerRef.current = controller
      controller.attach(canvas)
      const onWheel = (event: WheelEvent) => {
        event.preventDefault()
        const rect = canvas.getBoundingClientRect()
        controller.wheel(
          event.clientX - rect.left,
          event.clientY - rect.top,
          event.deltaY,
        )
      }
      canvas.addEventListener('wheel', onWheel, { passive: false })
      const observer = new ResizeObserver(() => {
        const rect = wrap.getBoundingClientRect()
        controller.resize(
          Math.max(1, Math.round(rect.width)),
          Math.max(1, Math.round(rect.height)),
        )
      })
      observer.observe(wrap)
      return () => {
        observer.disconnect()
        canvas.removeEventListener('wheel', onWheel)
        controller.destroy()
        controllerRef.current = null
      }
    }, [])

    useEffect(() => {
      const scene: GraphScene = {
        nodes: props.nodes,
        edges: props.edges,
        positions: props.positions,
        adjacency: props.adjacency,
        matches: props.matches,
        selectedId: props.selectedId,
        dockInset: props.dockInset,
        onSelect: props.onSelect,
      }
      controllerRef.current?.setScene(scene)
    }, [
      props.nodes,
      props.edges,
      props.positions,
      props.adjacency,
      props.matches,
      props.selectedId,
      props.dockInset,
      props.onSelect,
    ])

    useImperativeHandle(
      ref,
      () => ({
        zoomBy: (factor) => controllerRef.current?.zoomBy(factor),
        fitVisible: () => controllerRef.current?.fitVisible(),
      }),
      [],
    )

    const hoveredNode = hover
      ? props.nodes.find((node) => node.id === hover.id)
      : undefined

    return (
      <div ref={wrapRef} className="relative h-full w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          role="application"
          tabIndex={0}
          aria-label={props.label}
          className="block h-full w-full cursor-grab touch-none select-none"
          onPointerDown={(event) => {
            if (event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            const point = localPoint(event)
            controllerRef.current?.pointerDown(
              event.pointerId,
              point.x,
              point.y,
            )
          }}
          onPointerMove={(event) => {
            const point = localPoint(event)
            controllerRef.current?.pointerMove(
              event.pointerId,
              point.x,
              point.y,
            )
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) {
              event.currentTarget.releasePointerCapture(event.pointerId)
            }
            const point = localPoint(event)
            controllerRef.current?.pointerUp(event.pointerId, point.x, point.y)
          }}
          onPointerCancel={(event) => {
            const point = localPoint(event)
            controllerRef.current?.pointerUp(event.pointerId, point.x, point.y)
          }}
          onPointerLeave={() => controllerRef.current?.pointerLeave()}
          onKeyDown={(event) => {
            if (controllerRef.current?.keyDown(event.key)) {
              event.preventDefault()
            }
          }}
        />
        {hover && hoveredNode ? (
          <div
            className="pointer-events-none absolute z-20 max-w-60 rounded-control border border-border bg-surface px-2.5 py-1.5 shadow-float"
            style={{ left: hover.x, top: hover.y }}
          >
            <div className="truncate text-body font-medium text-text">
              {hoveredNode.title}
            </div>
            <div className="mt-0.5 font-mono text-caption text-muted">
              {copy.folders[hoveredNode.folder]} ·{' '}
              {copy.grafo.tooltipConnections(hoveredNode.degree)}
            </div>
          </div>
        ) : null}
      </div>
    )
  },
)
