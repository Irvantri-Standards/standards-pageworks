# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-03
- **Active Branch / PR:** `claude/project-thread-cacu3m` → PR #20, "Match formal document output to the TPL-E01-06 master". Holds all three parts as separate commits. Do not merge without the Owner saying "Merge".
- **Current Status:** The Owner asked for the formal document output to match the retired `TPL-E01-06_Formal-Document-Master.html`. Gap analysis found no conflict with `E01`/`E02`/`B04`; Pageworks was the one out of line. All three parts are implemented; `npm run check` green (114 tests), local E2E 14/14.

## Parts (Owner-approved direction)
1. **Frame:** shared true-size `A4PageFrame` (preview, Workspace rail, print), Parent-Endorsed Lockup, cover spine and edge strip, E02 badge and banner, master cover panel, footer, back page.
2. **Body styles (`E05`):** heading scale with numbers, tables (caption above, source below), square bullets, callouts, code, quote, clause, sign-off, Contents with H2 rows, distribution and revision history as captioned tables.
3. **Flowing pagination (ADR-008):** `A4FlowMeasurer` measures each body page in a hidden 170 mm column; `layoutFlow` (`src/utils/flowLayout.ts`) breaks at 225 mm with keep-with-next headings and captions, unsplit table rows with repeated headers, `\pagebreak`, continued `ol` numbering. Overflowing blocks raise an `E01 §5.2` check that blocks export (defect audit H4).

## Next Steps
- Baseline before this PR: `main` at `a80ce4b` (PR #19 live, smoke passed at `2007648`; upstream `irvantri-standards` `0414806`).
- After merge: live smoke test (`npm run smoke:live -- --wait-for-sha <sha>`).
- Follow-ups: split long paragraphs by line (`orphans`/`widows`), page-foot footnotes, review watermark (`E02 §5.3.3`), optional section-name toggle, offline fonts (`E01 §5.5.12`).

## Open Questions / Gotchas
- Cover now shows the master's six fields; Classification and Next Review moved to the back page. Editor label still says "Effective date" while the cover says "Issue date".
- Review watermark (`E02 §5.3.3`) and an optional "section name in header" toggle are not yet options; the section name is always shown on chapter, appendix and history pages.
- Main chunk 422 kB (402 kB on `main` after PR #19; +17 kB inline lockup, +3 kB flow); headroom ~78 kB.
- Carried from `main`: Cloudflare branch-preview failure is skipped by Owner choice (harmless); `E05 §5.6.4` connectors stay Deep Navy unless changed upstream first.
- Fonts still come from Google Fonts at runtime (no italic, not offline): separate follow-up against `E01 §5.5.12`.
- UI `StatusBadge` maps Draft to neutral, while document output follows `E02 §5.2.2` (Draft = warning).
- Reference renders and PDFs: project files `master-gap/`; gap analysis artifact "Formal Document Master Gap".
