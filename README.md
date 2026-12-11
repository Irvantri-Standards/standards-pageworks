<p>
  <img src="docs/assets/AST-B01-24_Pageworks-Lockup.svg" alt="Standards Pageworks — a product of Irvantri Standards" width="340" />
</p>

# Standards Pageworks

Offline-first browser authoring workspace for controlled **Folios** — A4 **Documents** and 16:9 **Decks** — with attachable **Figures** (**`Image`** / **`Vector`**), live normative **Preflight** verification, scoped print-to-PDF output, and client-side ISO 32000-1 PDF finishing.

## Key Features

- **Launchpad & Workspace (`Folios` | `Figures`)**: Create, search, filter, sort, multi-select (click, `Shift`, `Ctrl/Cmd`, marquee drag), duplicate with non-colliding copy identifiers, delete, import (`.pageworks.json`, `.json`, `.md`, `.txt`, `.html`), manage `Image` (PNG/JPEG) and `Vector` (SVG) figures, and run `Export workspace as JSON`.
- **Document Editor (A4)**: Structured front sections (`Cover`, `Distribution List`, `Table of Contents`, `Opening`), numbered Markdown `Chapters` with slash-insert snippets (`/` including unified `Figure` for `Image` and `Vector`), back sections (`Appendices`, `References`, `Revision History`, `Back Page`), `Command Palette` (`⌘K` / `Ctrl K`), live `Single`/`Scroll`/`Grid` A4 `Preview panel`, and live E01/E02/E05/C02/C04 `Preflight` checks with inline quick-fixes.
- **Deck Editor (16:9)**: 7 normative slide layouts (`Opening`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), `Speaker notes`, `Footer attribution`, live 16:9 `Preview panel`, and E04 `Preflight` checks.
- **Scoped Print & PDF Finishing**: Print to digital PDF (A4), Approved-only print to press PDF (`230 × 317 mm`, 3 mm bleed, 3 mm-offset crop marks, on-screen `Press preview`), print deck to PDF, and lazy-loaded `pdf-lib` finishing (`Choose saved PDF` → `Finish to digital/press PDF`) for ISO 32000-1 metadata, `/Lang`, `/Outlines` bookmarks, and PDF `TrimBox`/`BleedBox`.
- **Offline-First PWA & Self-Hosted Fonts**: Pre-cached via generated `/sw.js` with zero external font requests (self-hosted B03 Noto font family), strict CSP headers (`public/_headers`), and pre-paint theme initialization.
- **4 Theme Modes & Heroicons v2.0**: `light`, `irvantri`, `dark`, and `system` themes mapped directly to canonical `AST-D01-02` `--is-*` design tokens and Heroicons v2.0 (24×24 outline) icons.

## Tech Stack

- React 19 + TypeScript + Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- `pdf-lib` (dynamically imported on PDF finishing)
- Node built-in `node:test` runner via `tsx`

## Local Development

```bash
bun install --frozen-lockfile  # Bun 1.4.5, pinned in package.json
npm run dev          # Vite dev server on http://localhost:3000
npm run check        # Full local gate: lint + unit tests + build + static checks
npm run lint         # tsc --noEmit (strict mode)
npm test             # Run all unit test suites in src/utils/*.test.ts
npm run build        # Production build -> dist/ (+ dist/build-info.json & dist/sw.js)
npm run check:static # Static checks (focus rings, Heroicons, lazy boundaries, doc parity)
npm run sync:tokens  # Sync src/styles/irvantri-tokens.css from Irvantri-Standards/standards-design
```

## Deployment & Automated Verification (Cloudflare Workers Static Assets)

- **Build command:** `bun run build` *(emits `dist/` + `dist/build-info.json` with the deployed commit SHA)*
- **Build output directory:** `dist`
- **Environment variables:** None required (client-only offline-first SPA)
- **GitHub Actions gates:**
  - [PR body check](.github/workflows/pr-body-check.yml) — verifies platform attribution, status and recorded self-review under [the contributor rules](AGENTS.md).
  - `CI` (`.github/workflows/ci.yml`) — `bun install --frozen-lockfile`, strict `tsc`, `node:test`, `vite build`, and static/chunk-budget checks
  - `Browser E2E verification` (`.github/workflows/e2e.yml`) — Playwright Chromium + `axe-core` WCAG 2.2 AA + `@media print` A4/Press/16:9 PDF geometry
  - `Live deployment smoke test` (`.github/workflows/live-smoke.yml`) — after merges to `main`, waits for `build-info.json` on `https://standards-pageworks.haryirfantri.workers.dev/` to serve the exact merged commit SHA before running the live Playwright suite
  - `Upstream design-token drift check` (`.github/workflows/token-drift.yml`) — verifies `irvantri-tokens.css` stays in sync with `Irvantri-Standards/standards-design` on PRs, and weekly opens or updates a sync PR when upstream changes

## Project Governance Docs

- [`AGENTS.md`](./AGENTS.md) — AI operating rules, multi-platform protocol, diff discipline, and verification commands
- [GitHub Issues](https://github.com/Irvantri-Standards/standards-pageworks/issues) — Backlog: one concern per issue, with risk class; handoff notes for unfinished work live on the PR or issue
- [`docs/adr/`](./docs/adr/README.md) — Architecture Decision Records: one durable "why" per file, with status
- [`PRD.md`](./PRD.md) — Product scope, core user flows, normative preflight rules, and Out of Scope items
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — Tech stack, folder ownership, `localStorage` keys, and Protected Working Areas
- [`DESIGN.md`](./DESIGN.md) — Color/typography tokens, Heroicons v2.0 convention, and Finalized UI Areas
- [`GLOSSARY.md`](./GLOSSARY.md) — Canonical product UI nomenclature, casing rules, and retired terms
- [`ROADMAP.md`](./ROADMAP.md) — Completed milestones, upcoming features, and maintenance backlog
