# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-03
- **Active Branch / PR:** `claude/project-thread-cacu3m` → PR 1 of 3, "Match formal document output to the TPL-E01-06 master" (frame, cover, lockup, status marking).
- **Current Status:** The Owner asked for the formal document output to match the retired `TPL-E01-06_Formal-Document-Master.html`. Gap analysis found no conflict with `E01`/`E02`/`B04`; Pageworks was the one out of line. PR 1 adds a shared true-size `A4PageFrame` (preview, Workspace rail and print), the Parent-Endorsed Lockup, cover spine and edge strip, E02 badge and banner, master cover panel, footer and back page.

## Plan (3 PRs, Owner-approved direction)
1. **PR 1 (this branch):** page frame, cover, back page, status marking. `npm run check` green (98 tests), local E2E 14/14.
2. **PR 2:** body element styles to master (`E05`): heading scale with `1  Title` numbering, tables (uppercase header, no outer box, caption above, source below), square bullets, five callout types, code, quote, clause, sign-off, Contents with level 2, distribution and revision history as captioned tables (history gains the `Type` column).
3. **PR 3:** in-house flowing paginator in `src/utils/` (Owner chose this over Paged.js on 2026-12-03): split paragraphs, lists and table rows across `170 × 225 mm` body boxes, repeat table headers, H1 on a new page, Contents page numbers, and block export on overflow (closes defect audit H4).

## Open Questions / Gotchas
- Cover now shows the master's six fields; Classification and Next Review moved to the back page. Editor label still says "Effective date" while the cover says "Issue date".
- Review watermark (`E02 §5.3.3`) and an optional "section name in header" toggle are not yet options; the section name is always shown on chapter, appendix and history pages.
- Main chunk grows ~17 kB for the inline lockup (402 kB on `main` after PR #19).
- Carried from `main`: Cloudflare branch-preview failure is skipped by Owner choice (harmless); `E05 §5.6.4` connectors stay Deep Navy unless changed upstream first.
- Fonts still come from Google Fonts at runtime (no italic, not offline): separate follow-up against `E01 §5.5.12`.
- UI `StatusBadge` maps Draft to neutral, while document output follows `E02 §5.2.2` (Draft = warning).
- Reference renders and PDFs: project files `master-gap/`; gap analysis artifact "Formal Document Master Gap".
