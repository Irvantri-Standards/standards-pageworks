# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-05
- **Active Branch / PR:** `main` (`f28e672` — Handoffs A–E and root doc parity CI gate all merged).
- **Current Status:** Clean `main` baseline (`f28e672`). Handoffs A–E (PRs #33–#38, plus upstream `irvantri-standards#51`) are all merged to `main` and verified via CI + Playwright E2E.

## Recently Completed
- **Handoff E — Extract `useDocumentAssets` Hook (PR #38, merged to `main` @ `f28e672`):** Moved `readFileAsDataUri`, `assetIndex`, and the 7 Assets Manager handlers out of `DocumentEditor.tsx` (1,014 → 755 lines) into `src/hooks/useDocumentAssets.ts` as a pure structural extraction (no UI, copy, or behavior changes; PR #34 synchronous `addedCount`/`reusedCount` notice computation preserved).
- **Root Doc Parity CI Gate (PR #37, merged to `main` @ `ab6773d`):** Added automated checks to `scripts/check-static.mjs` enforcing unit-test suite parity, `src/components/` & `src/hooks/` inventory parity in `ARCHITECTURE.md`, valid cross-doc section links, Press PDF dimension parity, and zero invalid Tailwind utilities (`py-0.2`, `ring-dashed`).
- **Handoff D — Root Docs Parity Sweep (PR #36, merged to `main` @ `b39730e`):** Synced `AGENTS.md`, `ARCHITECTURE.md`, `DESIGN.md`, `ROADMAP.md`, and `HANDOFF.md` to match PR #27 (`230 × 317 mm` Press PDF), PR #31 (Assets Manager & Picker), and 20 unit test suites.
- **Handoff C — Theme Contrast & UI Polish (PR #35, merged to `main` @ `10525e2`):** Fixed Launchpad hero trust-badge icon contrast (`text-light-on-deep dark:text-dark-primary`), upgraded Dark-mode editor top-bar icon/button contrast (`dark:text-dark-deep`), added explicit `dark:text-dark-on-surface-muted` on `CustomSelect` chevron, set `menuWidth="auto"` on `A4PreviewPane` mode dropdown, added `+{N} more in editor` indicator in `WorkspacePreviewRail`, and raised desktop row `⋮` baseline opacity to `sm:opacity-60`.
- **Handoff A — Irvantri Theme Under OS Dark Mode (upstream `irvantri-standards#51` @ `06b02ab` + PR #33, merged to `main` @ `20584c3`):** Excluded `[data-theme="irvantri"]` from `@media (prefers-color-scheme: dark)` in `AST-D01-02`, re-vendored `src/styles/irvantri-tokens.css` via `npm run sync:tokens`, and added a `theme.test.ts` regression.
- **Handoff B — Assets Upload Notice, Invalid Tailwind Utilities, Touch Targets & Tablist A11y (PR #34, merged to `main` @ `6273c3d`):** Fixed React 19 batched upload notice counters in `DocumentEditor.tsx`, replaced invalid `py-0.2` / `ring-dashed` utilities, aligned Assets UI touch targets (`min-h-space-11 md:min-h-[30px]`) and `rounded-sm` radii, and added WAI-ARIA Tabs keyboard navigation + `role="tabpanel"` wiring in `DocumentOutlineRail.tsx`.

## Next Recommended Task
- Plan **Milestone 8** in [`ROADMAP.md`](./ROADMAP.md) (candidate items: line-level paragraph pagination with `orphans`/`widows: 2`, page-foot footnotes, E02 §5.3.3 review watermark, optional running-header section toggle).

## Verification Baseline
- `npm run check`: passing (`tsc --noEmit` 0 errors, `150/150` unit tests across 20 suites, Vite build + `dist/build-info.json` + `dist/sw.js`, 6 JS chunks `< 500 kB`, 0 static errors, `Root doc parity & CSS : OK`).
- `npm run sync:tokens -- --check`: in sync with `haryirfantri/irvantri-standards` (`06b02ab`).
- Live production (`https://standards-pageworks.haryirfantri.workers.dev/`): verified via `.github/workflows/live-smoke.yml`.

## Open Questions / Gotchas
- Commercial CMYK PDF/X-4 press conversion remains an offline post-processing step via `irvantri-standards/tools/press_export.py` (noted directly in the Export dialog Press PDF card).
- Cloudflare branch-preview build fails on PRs (no `previews` config); Owner chose to skip it. Production deploys on `main` are unaffected.
- Upstream `irvantri-standards` Drive publish still needs to be run from `main` after PR #51 if Drive mirrors are updated.
