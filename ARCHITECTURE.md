# memoria — Architecture

Extends the WeFaber house architecture (`~/.claude/standards/ARCHITECTURE.md`). List only project specifics and deviations here; a deviation needs an ADR in `docs/adr/`.

## Purpose and scope

A read-only visualizer for the shared agent memory folder (`MEMORY_DIR`, default `C:/Users/Father/memory`). It shows a graph of notes and links (folder shapes, wikilink/markdown-link/`.md` reference edges, hub emphasis), a searchable note list, the parsed `log.md` activity feed and a data summary. Out of scope: editing notes, writing to memory, multi-user auth, remote storage.

## System shape

- **Frontend:** `src/` — Vite + React 19 + TypeScript (strict), SWC, Tailwind v4, `@wefaber/tokens` and `@wefaber/ui`. No router: four sections switched in `App.tsx` (`grafo`, `notas`, `actividad`, `datos`) with a left sidebar on desktop and a tab header on phone.
- **Data build:** `scripts/memory-graph.ts` walks the memory folder, parses frontmatter, markdown/wiki links and backtick `.md` refs, resolves targets through a basename/folder index, groups notes as `main` or `imports/<slug>`, and returns the `GraphData` snapshot. `scripts/vite-plugin-memory-graph.ts` serves it at `/graph.json` in dev (watches `.md` files and full-reloads), emits `dist/graph.json` on build when the folder exists, and fails the request with a readable message when the folder is missing (the app shows an error screen with retry).
- **Layout and rendering:** `src/lib/graph-sim.ts` runs a deterministic force layout (seeded from node ids, fixed tick count, no animation loop in idle). `src/lib/graph-render.ts` draws canvas frames on demand (device pixel ratio handled by `GraphCanvas`); colors and fonts come from CSS custom properties read at runtime (`graph-palette.ts`), never raw values.
- **Backend / data:** none. Data lives only in the local memory folder; the app never writes to it.
- **Jobs / integrations:** none.

## Directory map

```text
scripts/      memory scanner, graph CLI, Vite plugin, scanner tests
src/components/   NoteDetail, NoteBody (markdown renderer), ShapeSwatch, StatusScreen
src/features/     graph/ (canvas, filters, legend, overlays, controller), notes/, activity/, data/, shell/
src/lib/      types, copy, formatting, markdown parser, graph camera/viewport/model/nav/sim/render/style/shape/palette, hooks
memory/       project-local memory for agents (index, overview, decisions, ways-of-working, learnings)
docs/         documentation and ADRs
fixes/        annotations saved from dev (fixes/annotations/<project>/<timestamp>.json)
```

## Data and privacy

The graph snapshot contains note titles, ids, folders, descriptions, tags, link lists and excerpts from `C:/Users/Father/memory`. It is generated locally and must stay out of git (`public/graph.json` is not committed; `dist/` is ignored; CI has no memory folder and builds without `graph.json`). No telemetry, cookies or external requests; fonts are bundled via `@fontsource-variable`. If a secret ever lands in a note, it would appear in the snapshot: keep secrets out of memory notes, and in `.env` outside the repo.

## Quality gates

- `bun run check` runs typecheck, oxlint (`@wefaber/config`), oxfmt, tests (`scripts/memory-graph.test.ts`), `wefaber-quality` (0 issues) and `wefaber-slop` (0/100).
- CI: `.github/workflows/checks.yml` calls `wefaber/.github/.github/workflows/ci.yml@main`.
- Annotations live in `fixes/annotations/<project>/`, one timestamped JSON per save.
- `audit` (`wefaber/audit`) must exit 0 before opening a PR; its score line goes in the PR body (house rule).

## Deploy

None yet. Local use: `bun dev` or `bun run build && bun run preview`. Because the graph is built from a machine-local folder, any future hosted deploy needs a build machine that has the memory folder (or a private artifact), never the committed repo. Branch → PR → merge to `main` applies as everywhere; the repo has no server or workflow deploy yet.

## Deviations from house standards

None. (The memory folder is read from disk by a Vite plugin instead of a backend; if a remote/shared deploy is ever wanted, record an ADR for the data transport.)
