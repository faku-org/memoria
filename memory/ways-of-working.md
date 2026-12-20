---
name: 'memoria — ways of working'
description: 'Conventions, commands, gotchas and verification steps for memoria'
updated: '2026-12-20'
---

# memoria — Ways of working

## Commands

- `bun dev` — local dev server; `/graph.json` built on the fly from `MEMORY_DIR` (default `C:/Users/Father/memory`). Port auto-increments if busy; read the URL from the log.
- `bun run check` — typecheck, oxlint, format:check, tests, quality (`--max-issues 0`) and slop (`--max-slop 15`). Must be green before commit/PR.
- `bun run build` — `tsc -b` + Vite build; emits `dist/graph.json` when the memory folder exists.
- `bun run graph` — optional CLI writing `public/graph.json` (`--root`, `--out`); do not commit the output.
- `bun run preview -- --port 4180` — serve the built `dist/` for browser verification.

## Conventions

- House primitives only from `@wefaber/ui`; icons only from `runeicons-react`; sizes via `SWATCH_SIZE` / `ICON_SIZE` (`src/lib/sizes.ts`), repeated class strings via `ROW_LABEL` / `ROW_BUTTON` (`src/lib/styles.ts`).
- No raw colors in `src`: tokens by CSS var name (`--accent`, `--success`, `--warning`, `--review`, `--text`, `--text-muted`, `--bg`, ...). `@theme inline` in `src/index.css` restates the radius ladder for the quality gate.
- Canvas is drawn on demand from `graph-controller.ts`; layout and camera math live in `src/lib/graph-{sim,camera,viewport,model,nav}.ts` and are pure functions.
- Keep modules under the quality limits: ≤8 exports per file, functions <80 lines, complexity ≤12, no nested ternaries (use named helpers), no boolean params (use a viewport number or options object).

## Gotchas and verification

- `@wefaber/ui` `SectionTransition` accepts no className and its wrapper does not stretch: `App.tsx` compensates with `[&>div]:h-full` on `<main>` and `h-full` on the inner div when the section is the graph.
- `@wefaber/ui` `Button` sizes are `md` | `lg` only; `Popover` panel is `w-64` fixed (`className` is concatenated, do not override width).
- The dev annotate overlay (`#wf-annotate-host`) intercepts clicks near the edges in Playwright; use the built preview (`bun run preview`) or `force: true` for automated clicks.
- Playwright is available via `bunx playwright` (`msedge` channel) with scripts in `C:/Users/Father/AppData/Local/Temp/opencode/pw/shoot.mjs`; screenshots go to temp, never into the repo. For PR before/after images: new screen = `Before: New`.
- Verify real behavior: load app, check `/graph.json` 200 with expected node/edge counts (171/202 on Faku's memory), click search result → Dock opens, ArrowRight moves to neighbor, Escape closes, sections switch, mobile 390px has 0 horizontal overflow and no console errors.
- Memory scanner tests: `bun test scripts/memory-graph.test.ts` (8 pass). Update fixtures when changing scanner output.
