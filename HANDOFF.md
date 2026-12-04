# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-03
- **Active Branch / PR:** `main` (`56ab11c` — PR #30 & PR #31 merged and live-verified on Cloudflare)
- **Current Status:** Clean `main` baseline. Compact `asset:<id>` figure storage (`ADR-010`), the Left Rail `Outline | Assets` Manager (`DocumentAssetsPanel.tsx`), and the focused inline `/` & `+` Asset Picker popover (`AssetPickerPopover.tsx`) are merged and verified in production (`Live deployment smoke test` run `47250717558`).

## Recently Completed
- **Document Editor Assets Manager & Inline Picker (PR #31, merged to `main` @ `56ab11c`):** Added `src/utils/figureAssets.ts` (+ unit tests), `DocumentAssetsPanel.tsx` in the Left Rail `Outline | Assets` tab (upload/drag-drop, white-backed thumbnails, format/size/`Digital only`/`Needs sanitize` badges, clickable where-used jump links, single & 2-up insertion, inline rename updating all `asset:<id>` refs, replace in place with smart `.png` → `.svg` extension sync, SVG sanitize/preset, download, `ConfirmDialog` delete & Clean up unused, browser storage meter), and `AssetPickerPopover.tsx` inside `#slash-menu` (strictly choose existing or upload new).
- **Compact Figure Asset References (PR #30, merged to `main` @ `bf085c3`, `ADR-010`):** Stored embedded figure payloads in `FormalDocumentDraft.assets` with compact `asset:<id>` Markdown links and full preview/print/preflight/export/import parity.
- **Defect Audit Phases 1–6 + Live CSP E2E Fix (PRs #23–#29):** All 6 phases complete and live-verified on Cloudflare (`https://standards-pageworks.haryirfantri.workers.dev/`), plus upstream `M15` (`REC-A04-031`) merged & Drive-published in `haryirfantri/irvantri-standards` (`9d21a94`).

## Next Recommended Task
- Plan **Milestone 8** in [`ROADMAP.md`](./ROADMAP.md) (candidate items: line-level paragraph pagination with `orphans`/`widows: 2`, page-foot footnotes, E02 §5.3.3 review watermark, optional running-header section toggle).

## Verification Baseline
- `npm run check`: passing (`tsc --noEmit` 0 errors, `149/149` unit tests across 20 suites, Vite build + `dist/build-info.json` + `dist/sw.js`, 6 JS chunks `< 500 kB`, 0 static errors).
- `npm run sync:tokens -- --check`: in sync with `haryirfantri/irvantri-standards`.
- Live production (`https://standards-pageworks.haryirfantri.workers.dev/`): verified at `56ab11c` via `.github/workflows/live-smoke.yml` (`47250717558`).

## Open Questions / Gotchas
- Commercial CMYK PDF/X-4 press conversion remains an offline post-processing step via `irvantri-standards/tools/press_export.py` (noted directly in the Export dialog Press PDF card).
- Cloudflare branch-preview build fails on PRs (no `previews` config); Owner chose to skip it. Production deploys on `main` are unaffected.
