# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-03
- **Active Branch / PR:** `fix/compact-figure-asset-refs` (PR ready to review/merge)
- **Current Status:** Eliminated raw base64/SVG `data:image/...` blobs from the prose editor via `FormalDocumentDraft.assets` + compact `asset:<id>` Markdown links (`ADR-010`), with full preview/print/preflight/export/import parity and backward compatibility.

## Recently Completed
- **Compact Figure Asset References (`fix/compact-figure-asset-refs`, `ADR-010`):** Stored embedded PNG/JPEG/SVG data URIs in `FormalDocumentDraft.assets` keyed by clean readable IDs (`![Alt](asset:code-generated-image-1.png)`), auto-hoisted legacy/pasted `data:image/...` without bumping `updatedAt`, resolved `asset:<id>` across live preview, `A4FlowMeasurer`, `ExportDialog` print & Press PDF raster blocking, `preflight.ts` (including missing-asset `E05 §5.6.2` and `E05 §5.6.4` SVG audit), `applyDraftLineFix` (`sanitize-svg` in-place), portable CommonMark reference-link `.md` export/import round-trip, and safe unused-asset pruning on chapter delete / JSON export / editor exit.
- **Defect Audit Phases 1–6 + Live CSP E2E Fix (PRs #23–#29, merged to `main` @ `dfd102a`):** All 6 phases complete and live-verified on Cloudflare (`https://standards-pageworks.haryirfantri.workers.dev/`), plus upstream `M15` (`REC-A04-031`) merged & Drive-published in `haryirfantri/irvantri-standards` (`9d21a94`).

## Next Recommended Task
- Merge `fix/compact-figure-asset-refs` after `CI` + `Browser E2E verification` pass and confirm `Live deployment smoke test` passes on Cloudflare.
- Then plan **Milestone 8** in [`ROADMAP.md`](./ROADMAP.md) (candidate items: line-level paragraph pagination with `orphans`/`widows: 2`, page-foot footnotes, E02 §5.3.3 review watermark, optional running-header section toggle).

## Verification Baseline
- `npm run check`: passing (`tsc --noEmit` 0 errors, `142/142` unit tests across 19 suites, Vite build + `dist/build-info.json` + `dist/sw.js`, 6 JS chunks `< 500 kB`, 0 static errors).
- `npm run sync:tokens -- --check`: in sync with `haryirfantri/irvantri-standards`.
- Live production (`https://standards-pageworks.haryirfantri.workers.dev/`): verified via `.github/workflows/live-smoke.yml`.

## Open Questions / Gotchas
- Commercial CMYK PDF/X-4 press conversion remains an offline post-processing step via `irvantri-standards/tools/press_export.py` (noted directly in the Export dialog Press PDF card).
- Cloudflare branch-preview build fails on PRs (no `previews` config); Owner chose to skip it. Production deploys on `main` are unaffected.
