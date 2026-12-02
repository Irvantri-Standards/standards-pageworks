# Standards Pageworks

Offline-first browser authoring workspace for controlled **A4 Formal Documents** and **16:9 Presentations** with live normative preflight verification, scoped print-to-PDF output, and client-side ISO 32000-1 PDF finishing.

## Key Features

- **Workspace Library**: Create, search, filter, sort, multi-select (click, `Shift`, `Ctrl/Cmd`, marquee drag), duplicate with non-colliding copy codes, delete, import (`.pageworks.json`, `.json`, `.md`, `.txt`, `.html`), and export JSON backups.
- **Formal Document Editor (A4)**: Structured front matter (Cover, Distribution list, Contents), numbered Markdown chapters with slash-insert snippets (`/`), back matter (Appendices, Revision history, Back page), command palette (`Cmd/Ctrl+K`), live `single`/`scroll`/`spread` A4 preview, and live E01/E02/E05/C02/C04 preflight checks with inline quick-fixes.
- **16:9 Presentation Editor**: 7 normative slide layouts (`Title Cover`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), speaker notes, live 16:9 preview, and E04 preflight checks.
- **Scoped Print & PDF Finishing**: Scoped Digital A4 PDF, Approved-only Commercial Press A4 PDF (3 mm bleed), 16:9 deck PDF, and lazy-loaded `pdf-lib` Step 2 finishing for ISO 32000-1 metadata, `/Lang`, and clickable `/Outlines` bookmarks.
- **4 Theme Modes & Heroicons v2.0**: `light`, `irvantri`, `dark`, and `system` themes built on Tailwind CSS v4 `@theme` tokens and Heroicons v2.0 (24×24 outline) icons.

## Tech Stack

- React 19 + TypeScript + Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- `pdf-lib` (dynamically imported on PDF finishing)
- Node built-in `node:test` runner via `tsx`

## Local Development

```bash
npm install
npm run dev        # Vite dev server on http://localhost:3000
npm run lint       # tsc --noEmit
npm run build      # Production build -> dist/
npm test           # Run all unit tests in src/utils/*.test.ts
```

## Deployment (Cloudflare Pages / Workers Static Assets)

- **Build command:** `bun run build` *(or `npm run build`)*
- **Build output directory:** `dist`
- **Environment variables:** None required (client-only offline-first SPA)

## Project Governance Docs

- [`AGENTS.md`](./AGENTS.md) — AI operating rules, diff discipline, and verification commands
- [`PRD.md`](./PRD.md) — Product scope, core user flows, normative preflight rules, and Out of Scope items
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Tech stack, folder ownership, `localStorage` keys, and Protected Working Areas
- [`DESIGN.md`](./DESIGN.md) — Color/typography tokens, Heroicons v2.0 convention, and Finalized UI Areas
- [`ROADMAP.md`](./ROADMAP.md) — Completed milestones and planned work
