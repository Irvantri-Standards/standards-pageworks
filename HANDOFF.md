# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-04
- **Active Branch / PR:** `claude/project-thread-t41vzr`, Phase 1 of the defect-audit fix plan (Owner: "Fix all", in phases).
- **Current Status:** Phase 1 (document editing and output) done on the branch; Phases 2 to 6 pending. Plan: 1 document output (M2, M3, M5, M9, M10, cover overflow, date label, L2, L10, H7); 2 responsive and accessibility (H6, M11, L1, L3, L4, preview scroll); 3 data safety (M4, M6, M7, M12, L5); 4 offline, fonts and security (H1, M8, M14, L7); 5 Press PDF and slides (H5, H3 slides, slide overflow); 6 tokens, test gate and docs (M1, M13, L8, L11, L12, M15).

## Recently Completed
- **Phase 1 (this branch):** solid 2 px focus rings everywhere plus a static gate against `/NN` alpha rings (H7); UI `StatusBadge` uses the same E02 tone map as output via `src/utils/statusTones.ts` (M2); blank cover values render as `—`, no sample fallbacks such as `PRC-014` or `v0.1.0` (M3); `src/utils/coverFields.ts` holds each cover field's label, placeholder and `maxLength` (E01 §5.5.4, M10) and the waiver ID and expiry rules (E02 §5.3.5, M9); `A4FlowMeasurer` measures the true-size cover and `addCoverOverflowIssues` blocks export when the title block overflows or the panel overlaps it (E01 §5.5.5); editor says "Issue date"; clause, sign-off and cross-reference snippets come from `src/utils/snippets.ts` with an anchor picker (M5); identical checks are de-duplicated, page lists accept commas, Step 2 is disabled while Step 1 is blocked, blocked cards keep full-contrast text (L2, L10).
- **PR #20 (`3fc5082`) — TPL-E01-06 master parity, three commits:**
  1. **Frame:** shared true-size `A4PageFrame` (preview, Workspace rail, print), Parent-Endorsed Lockup, cover spine and edge strip, E02 badge and banner, master cover panel, `title | version` footer, back page (defect audit H2, H3; ADR-007).
  2. **Body styles (`E05`):** numbered heading scale, captioned tables with source line, square bullets, callouts, code, quote, clause, sign-off, Contents with H2 rows, distribution and revision history as captioned tables.
  3. **Flowing pagination (ADR-008):** `A4FlowMeasurer` measures body pages in a hidden 170 mm column; `layoutFlow` (`src/utils/flowLayout.ts`) breaks at 225 mm with keep-with-next headings and captions, whole table rows with repeated headers, `\pagebreak`, continued `ol` numbering. A block taller than one page raises an `E01 §5.2` check that blocks export (defect audit H4).
- **PRs #19 and #21:** `useWorkspaceMarquee` hook, lazy-loaded `workspaceImport.ts`, handoff refresh.

## Next Recommended Task
- Define **Milestone 8** in `ROADMAP.md`. Candidate items from PR #20: split long paragraphs by line (master `orphans`/`widows: 2`), footnotes at the page foot, review watermark (`E02 §5.3.3`), optional section-name toggle in the running header, offline embedded fonts (`E01 §5.5.12`).

## Verification Baseline
- `npm run check`: passing (`tsc --noEmit` 0 errors, 126/126 unit tests across 18 suites, 5 JS chunks `< 500 kB`, main `index` 424.5 kB, headroom ~75 kB).
- Live production (`https://standards-pageworks.haryirfantri.workers.dev/`): `npm run smoke:live` passed at `3fc5082`. Right after a deploy the first run can time out on the home page while the edge catches up; one re-run a minute later is enough.

## Open Questions / Gotchas
- The section name always shows in the running header on chapter, appendix and history pages.
- Fonts still come from Google Fonts at runtime (no italic, not offline).
- Cloudflare branch-preview build fails on every PR (no `previews` config); Owner chose to skip it. Production deploys are unaffected.
- `E05 §5.6.4` connectors stay Deep Navy unless changed upstream first (`REC-A04-031`).
- Reference renders and PDFs: project files `master-gap/`; gap analysis artifact "Formal Document Master Gap".
