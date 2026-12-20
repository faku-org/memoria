---
name: 'memoria'
description: 'Project memory for memoria: overview, decisions, ways of working and learnings'
updated: '2026-12-20'
---

# memoria — Memory

Project-local memory for agents working in this repo. Read this file before starting work and write durable project facts here as they appear (state, decisions, conventions, learnings). Record facts, not session logs; never store secrets, tokens or private keys.

| File                                     | What it covers                                                   |
| ---------------------------------------- | ---------------------------------------------------------------- |
| [overview.md](overview.md)               | What the project is, who it is for, current state and next steps |
| [decisions.md](decisions.md)             | Durable decisions and why (link an ADR when there is one)        |
| [ways-of-working.md](ways-of-working.md) | Project conventions, commands, gotchas and verification steps    |
| [learnings.md](learnings.md)             | Mistakes, fixes and reusable learnings                           |

## Current state

- v0.1.0: read-only viewer of the shared memory folder with four sections (Grafo, Notas, Actividad, Datos) and a shared Dock detail.
- Scanner + Vite plugin + 8 tests in `scripts/`; `bun run check` green (quality 0 issues, slop 0/100).
- Issue `faku-org/memoria#1` tracks the graph viewer; `wefaber/wegraph#51` tracks a large WeGraph graph UI improvement.
- Not deployed: runs locally with `bun dev` / `bun run preview`; memory data is never committed.
