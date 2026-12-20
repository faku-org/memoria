---
name: 'memoria — learnings'
description: 'Mistakes, fixes and reusable learnings for memoria'
updated: '2026-12-20'
---

# memoria — Learnings

- **Quality radices:** `tokens/radius-off-ladder` only reads stylesheets inside the project (`src/index.css`), not node_modules. Fix: an `@theme inline` block in `src/index.css` mapping `--radius-control/card/panel/tile` to the tokens. Same applies to any project using `@wefaber/tokens`.
- **Ad-hoc colors:** `tokens/ad-hoc-color` rejects hex/rgb/oklch in `src`; canvas needs colors from CSS vars (`getComputedStyle`), so read the palette once and key it by token name.
- **Repeated literals:** `dry/magic-number` counts identical icon/box sizes across files (even inside JSX props like `size={11}`); keep a shared `SWATCH_SIZE` / `ICON_SIZE` constant file. `dry/repeated-classes` catches 3+ identical long class strings; extract a constant or component.
- **KISS rules:** `kiss/long-function` triggers at ~80 lines, `kiss/complexity` >12, `kiss/boolean-params` on `(flag: boolean)` helpers (use a number/options object). Extract hooks (`use-graph-filters`, `use-graph-data`), child components and pure helpers early.
- **Cohesion rules:** `cohesion/many-exports` counts interfaces + functions + consts; split modules by concern (camera vs viewport, model vs nav).
- **Slop rule:** `components/card-grid` flags 3 equal cards in a grid (even small KPI tiles). Use a plain flex row of stats without card chrome.
- **Mobile graph space:** filter chips wrapped over ~290 px on a 390 px screen; collapsing them behind a `Filtros` button (`sm:hidden`, `hidden`/`flex` toggle) restores most of the canvas. Verify with a 390×844 screenshot.
- **Duplicate memory titles:** `name: overview` repeats across `projects/*/overview.md`; qualify duplicates with the parent folder in the scanner, not in the UI.
- **Playwright clicks blocked by `#wf-annotate-host` in dev:** the annotate overlay sits over the viewport corner; test the built preview instead of fighting the overlay.
- **Vite dev port auto-increments:** 5173 was busy and Vite landed on 5179; always read the actual URL from the dev log before curling or screenshotting.
