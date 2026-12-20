# memoria

Local React viewer for Faku's shared agent memory (`C:/Users/Father/memory`): an interactive force-laid graph of notes and the links between them, plus a searchable note index, the `log.md` activity feed, and a data summary. It replaces opening raw markdown files one by one, so an agent or a person can see what exists, what is linked, and what is isolated before editing. It reads the memory folder on the machine where it runs; it never writes to it.

## Stack

Vite (on Bun) + React 19 + TypeScript (strict), SWC, Tailwind v4, `@wefaber/tokens`, `@wefaber/ui`, `runeicons-react`, motion, animejs, `@wefaber/annotate`, oxlint, oxfmt, `@wefaber/quality`, `@wefaber/slop`.

## Getting started

```bash
bun install
bun dev          # /graph.json is built on the fly from MEMORY_DIR (default C:/Users/Father/memory)
bun run build    # emits dist/ and dist/graph.json when the memory folder exists
bun run check    # typecheck, lint, format:check, tests, quality, slop
bun run graph    # optional CLI: writes public/graph.json from MEMORY_DIR / --root / --out
```

`MEMORY_DIR` can point to another memory checkout. Memory data is never committed (`public/graph.json` is not in git; `dist/` is ignored).

Annotations made in dev with the overlay (`Alt+Shift+A`, `@wefaber/annotate`) are saved to `fixes/annotations/<project>/<timestamp>.json`, one file per save (history is kept).

Project memory lives in `memory/index.md`: read it before working and update it with durable decisions, conventions and learnings.

## Structure

- `src/` — application code (`components/`, `features/`, `lib/`).
- `scripts/` — memory scanner (`memory-graph.ts`), graph CLI (`build-graph.ts`), Vite plugin (`vite-plugin-memory-graph.ts`) and tests.
- `fixes/annotations/` — historical JSON annotations written by the dev overlay (one file per save).
- `memory/` — project-local memory for agents (`memory/index.md` is the entry point).
- `docs/` — index of project documentation.
- `ARCHITECTURE.md`, `DESIGN.md` — project specifics; both extend the WeFaber house standards.

## Documentation

- [docs/README.md](docs/README.md) — documentation index.
- [ARCHITECTURE.md](ARCHITECTURE.md) — shape, data, deploy and deviations.
- [DESIGN.md](DESIGN.md) — theme, components and design decisions.
