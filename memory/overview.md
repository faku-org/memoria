---
name: 'memoria — overview'
description: 'What memoria is, who it is for, current state and next steps'
updated: '2026-12-20'
---

# memoria — Overview

## What it is

A local React app that visualizes Faku's shared agent memory (`C:/Users/Father/memory`) as an interactive graph, with searchable notes, the `log.md` activity feed and a data summary. Built for Faku and his agents to see what notes exist, how they link and what is isolated — read-only, it never edits the memory folder.

## Current state

- Commit on `dev` (PR to `main` pending): the full viewer.
- Sections: **Grafo** (canvas with force layout, folder shapes, link kinds, search + results overlay, filters, legend, zoom/fit, detail in Dock, keyboard arrows/Escape), **Notas** (search + folder chips + paginated rows), **Actividad** (log.md grouped by date), **Datos** (KPIs, folder bars, top connected, isolated, recent, how it is built).
- Scanner: 171 notes, 202 edges, 69 activity entries in ~90 ms on the real folder; layout ~70 ms; deterministic (seeded from ids, fixed ticks, no idle loop).
- Works on desktop sidebar and phone tab header; mobile filters collapse behind a "Filtros" toggle.

## Next steps

- Issue `faku-org/memoria#1`: the graph viewer (this release); follow-ups there if Faku asks for more graph interactions.
- `wefaber/wegraph#51`: separate large UI improvement of WeGraph's graph; scope still to be agreed with Faku.
- Possible later work (not decided): hosted/shared deploy if anyone other than Faku needs it; time/cluster filters.
