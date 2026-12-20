import { BackToTop, Button, Dock, SectionTransition } from '@wefaber/ui'
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { NoteDetail } from '@/components/NoteDetail'
import { StatusScreen } from '@/components/StatusScreen'
import { ActivitySection } from '@/features/activity/ActivitySection'
import { DataSection } from '@/features/data/DataSection'
import { GraphSection } from '@/features/graph/GraphSection'
import { NotesSection } from '@/features/notes/NotesSection'
import { MobileHeader, Sidebar } from '@/features/shell/AppShell'
import { copy } from '@/lib/copy'
import type { Point } from '@/lib/graph-camera'
import { buildGraphIndex, type GraphIndex } from '@/lib/graph-model'
import { computeLayout } from '@/lib/graph-sim'
import type { SectionId } from '@/lib/navigation'
import type { GraphData, GraphNode } from '@/lib/types'
import { useGraphData } from '@/lib/use-graph-data'
import { useViewportWidth } from '@/lib/use-viewport'

const DOCK_WIDTH = 424
const WIDE_VIEWPORT = 768
const BACK_TO_TOP_MARGIN = 24

function findSelectedNode(
  index: GraphIndex,
  id: string | null,
): GraphNode | null {
  return id ? (index.nodes.get(id) ?? null) : null
}

function graphMainClass(isGraph: boolean): string {
  return isGraph
    ? 'h-[calc(100dvh-3.5rem)] overflow-hidden [&>div]:h-full md:h-dvh'
    : ''
}

function shellBodyClass(isGraph: boolean): string {
  return isGraph ? 'h-full' : 'min-h-full'
}

function isWideViewport(viewportWidth: number): boolean {
  return viewportWidth >= WIDE_VIEWPORT
}

function dockWidthFor(viewportWidth: number): number {
  return isWideViewport(viewportWidth) ? DOCK_WIDTH : viewportWidth
}

function dockInsetFor(viewportWidth: number, hasSelection: boolean): number {
  return isWideViewport(viewportWidth) && hasSelection ? DOCK_WIDTH : 0
}

function backToTopRight(viewportWidth: number, hasSelection: boolean): number {
  return isWideViewport(viewportWidth) && hasSelection
    ? DOCK_WIDTH + BACK_TO_TOP_MARGIN
    : BACK_TO_TOP_MARGIN
}

function useEscapeClear(
  selectedId: string | null,
  setSelectedId: (id: string | null) => void,
): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && selectedId) setSelectedId(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, setSelectedId])
}

function SectionBody({
  section,
  data,
  index,
  positions,
  selectedId,
  dockInset,
  onSelect,
}: {
  section: SectionId
  data: GraphData
  index: GraphIndex
  positions: Map<string, Point>
  selectedId: string | null
  dockInset: number
  onSelect: (id: string | null) => void
}) {
  if (section === 'grafo') {
    return (
      <GraphSection
        data={data}
        index={index}
        positions={positions}
        selectedId={selectedId}
        dockInset={dockInset}
        onSelect={onSelect}
      />
    )
  }
  if (section === 'notas') {
    return (
      <NotesSection
        data={data}
        index={index}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    )
  }
  if (section === 'actividad') {
    return <ActivitySection data={data} index={index} onSelect={onSelect} />
  }
  return <DataSection data={data} onSelect={onSelect} />
}

function DetailDock({
  open,
  width,
  node,
  index,
  inGraph,
  onClose,
  onSelect,
  onGoToGraph,
}: {
  open: boolean
  width: number
  node: GraphNode | null
  index: GraphIndex
  inGraph: boolean
  onClose: () => void
  onSelect: (id: string | null) => void
  onGoToGraph: () => void
}) {
  return (
    <Dock open={open} width={width}>
      {node ? (
        <NoteDetail
          node={node}
          index={index}
          inGraph={inGraph}
          onClose={onClose}
          onSelect={onSelect}
          onGoToGraph={onGoToGraph}
        />
      ) : null}
    </Dock>
  )
}

function Workspace({
  data,
  viewportWidth,
}: {
  data: GraphData
  viewportWidth: number
}) {
  const [section, setSection] = useState<SectionId>('grafo')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const index = useMemo(() => buildGraphIndex(data), [data])
  const positions = useMemo(() => computeLayout(data.nodes, data.edges), [data])
  useEscapeClear(selectedId, setSelectedId)
  const selectedNode = findSelectedNode(index, selectedId)
  const isGraph = section === 'grafo'
  const hasSelection = selectedNode !== null
  const dockInset = dockInsetFor(viewportWidth, hasSelection)
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div className="flex min-h-dvh w-full bg-bg text-text">
          <Sidebar
            section={section}
            onSection={setSection}
            notes={data.nodes.length}
            edges={data.edges.length}
            source={data.source}
          />
          <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
            <MobileHeader section={section} onSection={setSection} />
            <main className={`min-w-0 flex-1 ${graphMainClass(isGraph)}`}>
              <SectionTransition id={section} lift={false}>
                <div className={shellBodyClass(isGraph)}>
                  <SectionBody
                    section={section}
                    data={data}
                    index={index}
                    positions={positions}
                    selectedId={selectedId}
                    dockInset={dockInset}
                    onSelect={setSelectedId}
                  />
                </div>
              </SectionTransition>
            </main>
          </div>
          <DetailDock
            open={hasSelection}
            width={dockWidthFor(viewportWidth)}
            node={selectedNode}
            index={index}
            inGraph={isGraph}
            onClose={() => setSelectedId(null)}
            onSelect={setSelectedId}
            onGoToGraph={() => setSection('grafo')}
          />
          {isGraph ? null : (
            <BackToTop
              label={copy.actions.backToTop}
              right={backToTopRight(viewportWidth, hasSelection)}
            />
          )}
        </div>
      </MotionConfig>
    </LazyMotion>
  )
}

export default function App() {
  const { data, error, retry } = useGraphData()
  const viewportWidth = useViewportWidth()
  if (error) {
    return (
      <StatusScreen
        title={copy.errorTitle}
        body={`${copy.errorBody} (${error})`}
      >
        <Button variant="primary" onClick={retry}>
          {copy.retry}
        </Button>
      </StatusScreen>
    )
  }
  if (!data) return <StatusScreen title={copy.loading} />
  return <Workspace data={data} viewportWidth={viewportWidth} />
}
