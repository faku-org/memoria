# memoria — Design

Extends the WeFaber house design (`~/.claude/standards/DESIGN.md`). A lower layer only narrows; record project specifics here.

## Identity and theme

- Tokens: `@wefaber/tokens`, theme `forest` (dark) imported in `src/index.css`; `@theme inline` restates the radius ladder (`control`, `card`, `panel`, `tile`) so the quality gate reads it. No raw hex/rgb/oklch in `src`: canvas colors and fonts are read from CSS custom properties at runtime (`src/lib/graph-palette.ts`).
- Fonts: Geist (UI), Archivo (headings), Geist Mono (labels/meta), bundled through `@fontsource-variable` in `src/main.tsx`.
- Mood: a quiet instrument panel around a living map. Dark green canvas, one accent (lime) for selection/highlights, folder identity through both shape and text-token color so the picture reads without color.
- Recognizable element: the graph itself — root hub at the origin with the everyday memory in a spiral cluster, imported project dumps as small satellite clusters around it.

## Components

- House primitives from `@wefaber/ui`: `Button`, `IconButton`, `Chip`, `Field`, `Popover`, `Dock`, `SectionTransition`, `BackToTop`, `EmptyState`, plus `LazyMotion` + `MotionConfig reducedMotion="user"` around the workspace.
- Product components: `src/components/ShapeSwatch.tsx` (SVG shape of a folder), `NoteDetail.tsx` + `NoteBody.tsx` (markdown body renderer with clickable internal links, connections list, copy-path, "Ver en el grafo"), `StatusScreen.tsx` (loading/error).
- Feature components: `features/graph/` (`GraphCanvas`, `GraphFilters`, `GraphLegend`, `GraphOverlays`, `GraphSection`, `use-graph-filters`, `graph-controller`), `features/notes/NotesSection`, `features/activity/ActivitySection`, `features/data/DataSection`, `features/shell/AppShell`.
- Shared constants: `src/lib/sizes.ts` (`SWATCH_SIZE`, `ICON_SIZE`), `src/lib/styles.ts` (`ROW_LABEL`, `ROW_BUTTON`), `src/lib/motion.ts`, `src/lib/copy.ts` (all UI copy in Spanish).

## Screen rules

- Left sidebar on desktop (`Sidebar`: Explorar → Grafo, Notas; Panorama → Actividad, Datos), compact top header with section tabs on phone (`MobileHeader`), same state in `App.tsx`. One section visible at a time via `SectionTransition`; the graph section fills the viewport height (`h-dvh` desktop, minus header on phone), long sections scroll with `BackToTop`.
- Detail opens in the shared `Dock` (424 px wide docked right on desktop, full-width sheet on phone); `Escape` closes it. In the graph the camera insets by the dock width; from other sections "Ver en el grafo" switches to the graph with the note selected.
- The app is read-only: there are no editable fields, so no autosave surface exists. Buttons are actions only (retry, copy path, filters, legend, zoom, fit, close, show more, clear filters).
- Graph controls on phone: search + "Filtros" toggle + "Leyenda" in one row; filter chips collapse behind the toggle so the canvas keeps the screen.

## Graph visual language

- Folder shapes (`src/lib/graph-style.ts`): raíz hexágono (`--accent`), temas círculo (`--text`), áreas cuadrado (`--success`), proyectos rombo (`--review`), personas triángulo (`--warning`), índices anillo (`--text-muted`), importados más (`--text-muted`). Radius grows with degree; hubs get extra weight.
- Edges (`EDGE_ORDER`): wikilink (accent solid), markdown link (muted solid), referencia `.md` (muted dashed). Hover/selection dims unrelated edges/nodes and shows the accent ring on linked nodes.
- Labels appear by degree-group priority and zoom threshold; hubs and selected/related notes are labelled first; labels have a background halo for legibility. Selected note shows an accent ring; matches from search show an accent ring; hover shows a text ring.
- Zoom controls (acercar, alejar, ajustar vista) bottom-right; a stats pill bottom-left (`X de Y notas · A de B vínculos`); search results overlay top-left over the canvas.
- The legend (`GraphLegend` Popover) explains types, link kinds and key hints.

## Motion

- `src/lib/motion.ts`: `CAMERA_TWEEN_MS = 180` for recentering on a selected note, `DRAG_THRESHOLD = 4` px before a press counts as pan; durations use the house `--dur-fast` token; `prefers-reduced-motion` respected (MotionConfig `reducedMotion="user"`, canvas camera tween skipped). No idle animation loop: layout is precomputed and frames draw on interaction.

## Open design decisions

- WeGraph's graph UI needs a large improvement (issue `wefaber/wegraph#51`), tracked separately from this app.
- Whether to add more visual encodings to the graph (clusters, time filter) is undecided; start from what the memory actually needs.
