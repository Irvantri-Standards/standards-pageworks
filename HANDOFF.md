# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-04
- **Active Branch / PR:** none open (`main` at `3fc5082`, merge of PR #20).
- **Current Status:** Idle. The formal document output now matches the retired `TPL-E01-06_Formal-Document-Master.html` (Owner request; no conflict with `E01`/`E02`/`B04`). Merged and live; live smoke passed at `3fc5082` (deploy SHA, Markdown import, reflow, axe WCAG 2.2 AA, Digital A4 and Press PDFs at 10 pages, 16:9 PDF).

## Recently Completed
- **PR #20 (`3fc5082`) — TPL-E01-06 master parity, three commits:**
  1. **Frame:** shared true-size `A4PageFrame` (preview, Workspace rail, print), Parent-Endorsed Lockup, cover spine and edge strip, E02 badge and banner, master cover panel, `title | version` footer, back page (defect audit H2, H3; ADR-007).
  2. **Body styles (`E05`):** numbered heading scale, captioned tables with source line, square bullets, callouts, code, quote, clause, sign-off, Contents with H2 rows, distribution and revision history as captioned tables.
  3. **Flowing pagination (ADR-008):** `A4FlowMeasurer` measures body pages in a hidden 170 mm column; `layoutFlow` (`src/utils/flowLayout.ts`) breaks at 225 mm with keep-with-next headings and captions, whole table rows with repeated headers, `\pagebreak`, continued `ol` numbering. A block taller than one page raises an `E01 §5.2` check that blocks export (defect audit H4).
- **PRs #19 and #21:** `useWorkspaceMarquee` hook, lazy-loaded `workspaceImport.ts`, handoff refresh.

## Next Recommended Task
- Define **Milestone 8** in `ROADMAP.md`. Candidate items from PR #20: split long paragraphs by line (master `orphans`/`widows: 2`), footnotes at the page foot, review watermark (`E02 §5.3.3`), optional section-name toggle in the running header, offline embedded fonts (`E01 §5.5.12`).

## Verification Baseline
- `npm run check`: passing (`tsc --noEmit` 0 errors, 114/114 unit tests across 16 suites, 5 JS chunks `< 500 kB`, main `index` 422.0 kB, headroom ~78 kB).
- Live production (`https://standards-pageworks.haryirfantri.workers.dev/`): `npm run smoke:live` passed at `3fc5082`. Right after a deploy the first run can time out on the home page while the edge catches up; one re-run a minute later is enough.

## Open Questions / Gotchas
- Editor label says "Effective date" while the cover panel says "Issue date".
- UI `StatusBadge` maps Draft to neutral, while document output follows `E02 §5.2.2` (Draft = warning).
- The section name always shows in the running header on chapter, appendix and history pages.
- Fonts still come from Google Fonts at runtime (no italic, not offline).
- Cloudflare branch-preview build fails on every PR (no `previews` config); Owner chose to skip it. Production deploys are unaffected.
- `E05 §5.6.4` connectors stay Deep Navy unless changed upstream first (`REC-A04-031`).
- Reference renders and PDFs: project files `master-gap/`; gap analysis artifact "Formal Document Master Gap".
