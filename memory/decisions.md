---
name: 'memoria — decisions'
description: 'Durable decisions for memoria and why'
updated: '2026-12-20'
---

# memoria — Decisions

## 2026-12-20 — Read the memory folder from disk via a Vite plugin, no backend

Context: the only consumer is local and the memory is a plain markdown folder. Choice: `scripts/memory-graph.ts` builds the snapshot; `scripts/vite-plugin-memory-graph.ts` serves `/graph.json` in dev (watches `.md`, reloads) and emits `dist/graph.json` in build only when the folder exists. Why: zero infrastructure, no copy of the data in git, instant dev loop. Cost: a hosted deploy would need a build machine with the folder (ADR if it ever happens).

## 2026-12-20 — Deterministic force layout precomputed, canvas drawn on demand

Choice: `graph-sim.ts` runs a fixed number of ticks seeded from node ids; main memory clusters around the root hub at the origin, each `imports/<slug>` is a satellite cluster on a sunflower spiral. `graph-render.ts` draws only on state/camera changes. Why: no jitter between reloads, no idle CPU/GPU loop, stable tests.

## 2026-12-20 — Shapes + tokens per folder, colors read from CSS vars

Choice: shape and text-token color per folder (`FOLDER_STYLE`), edge style per link kind (`EDGE_STYLE`); the canvas palette and fonts are read from CSS custom properties (`readPalette`/`readFonts`) instead of raw hex. Why: house rule forbids ad-hoc colors and the picture reads without color; theme stays in `@wefaber/tokens` (`forest`).

## 2026-12-20 — Duplicate note titles qualified with parent folder

Context: frontmatter `name` repeats across projects (`overview`, `ways-of-working`). Choice: `qualifyDuplicateTitles` in the scanner rewrites repeats to `<parent> · <title>`; imports keep `<slug> · MEMORY`. Why: graph labels and lists must be unambiguous.

## 2026-12-20 — All UI copy in `src/lib/copy.ts` (Spanish), prose in docs in English

Choice: every visible string lives in `copy.ts` in Rioplatense Spanish; repo docs stay English per repo convention. Why: single place to adjust wording and consistent tests/copy.
