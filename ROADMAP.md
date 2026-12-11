# ROADMAP.md — Standards Pageworks

For inspection planning and evidence requirements, see [Architecture §6](ARCHITECTURE.md#6-inspection-reports--defect-taxonomy-g03). Track inspection outcomes separately from feature milestones.

## Completed Milestones (Do Not Regress)

- [x] **Milestone 1 — Workspace Library & Theming**: Offline-first Workspace Library (`WorkspaceHome.tsx`), desktop file-explorer multi-selection (`workspaceSelection.ts`), context menus, right preview rail (`WorkspacePreviewRail.tsx`), `.pageworks.json`/`.md`/`.html` file import, JSON backup export, and 4-mode theming (`light`, `irvantri`, `dark`, `system`).
- [x] **Milestone 2 — Formal Document Editor & Preflight**: Structured A4 authoring (`DocumentEditor.tsx`, `DocumentOutlineRail.tsx`, `DocumentSectionPanels.tsx`), live `single`/`scroll`/`spread` A4 preview (`A4PreviewPane.tsx`), command palette (`Cmd/Ctrl+K`), and live E01/E02/E05/C02/C04 preflight checks with inline quick-fixes.
- [x] **Milestone 3 — 16:9 Presentation Editor**: Slide deck editor (`PresentationEditor.tsx`) with 7 normative slide layouts (`Opening` stored as `Title Cover`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), speaker notes, live 16:9 preview, and E04 preflight checks.
- [x] **Milestone 4 — Scoped Print-to-PDF & ISO 32000-1 Finishing**: One-click scoped print (`A4 portrait`, `230mm × 317mm` Press 3 mm bleed with `10 mm` trim inset & corner crop marks, `960px × 540px` 16:9 deck), `Include in PDF` section filtering, Step 2 `pdf-lib` ISO 32000-1 metadata + `/Lang` + `/Outlines` bookmark + `TrimBox`/`BleedBox` finishing (`pdfFinish.ts`), and local `.pageworks.json` / `.md` exports (`exportFiles.ts`).
- [x] **Milestone 5 — Stabilization & Data Integrity**: Resolved `BUG-01` through `BUG-05` (strict `docId` storage identity & unique copy codes, `DRAFT_KEY` pruning on delete, A4 Markdown table headers & multi-column rendering, revision calendar date validation, strict JSON import validation, and `localStorage` quota error banner), plus removed bottom status bars across both editors.
- [x] **Milestone 6 — Package Hygiene, Fidelity & Modularization**: Added `npm test` (29 tests across 7 suites), pruned unused dependencies & synced `bun.lock`, fixed print cleanup lifecycle & `app*` appendix H1 preflight, expanded A4 Markdown & multi-column slide tables, standardized all UI icons to Heroicons v2.0, code-split editors & `pdf-lib` (367 kB main chunk), modularized `PresentationEditor.tsx`, `DocumentSectionPanels.tsx`, and `WorkspaceHome.tsx`, fixed `Code` column truncation, added `README.md`, cleared Vite 8 `__dirname` warning, and cleaned `metadata.json`.
- [x] **Milestone 7 — Studio Launchpad & Authoring Upgrades**: Scroll-driven morphing Studio Launchpad header/art, full-width homepage parity, explorer header filter dropdowns & preview edge toggle, global scrollbar/focus-ring polish, dropdown/editor-panel standardization, critical visual fixes & 100% focus-ring coverage, alignment/width/height/token codification & differentiated Irvantri theme, Presentation Editor rail/palette parity, dead-code pruning, local image upload, rotated `{landscape}` tables, auto-numbered `{#id}` cross-references, and the normative diagram SVG preset.
- [x] **Milestone 8 — Flowing-Pagination Completion & Chrome Options**: Line-level paragraph splitting with `orphans`/`widows: 2` (#183), page-foot footnotes (#184), the `E02 §5.3.3` review watermark (#185), and the running-header section-name toggle (#186).

---

## Active Milestone — none planned yet

No milestone is currently active; Milestones 1–8 are complete. See `GLOSSARY.md`, `PRD.md`, and open
issues for the next scope.

---

## Maintenance & Modularization Backlog

- [x] **Modularize oversized modules (dedicated handoffs per `AGENTS.md §2`)**: Split `src/components/A4PreviewPane.tsx`, `src/components/WorkspaceHome.tsx`, `src/components/DocumentEditor.tsx`, and `src/utils/storage.ts` into focused sub-modules when next touched in a dedicated refactor handoff.
  - [x] `src/utils/storage.ts` → `storage.ts` (persistence) + `workspaceDefaults.ts` (item factories) + `workspaceImport.ts` (import parsing), re-exported for unchanged call sites.
  - [x] `src/components/A4PreviewPane.tsx` → `A4PreviewPane.tsx` (pane chrome) + `A4SheetContent.tsx` (per-sheet content) + `A4MarkdownRenderer.tsx` (Markdown → A4 nodes); main chunk −8.5 kB.
  - [x] `src/components/DocumentEditor.tsx` → pure `src/utils/documentSections.ts` (+ 12 unit tests) and `DocumentEditorTopBar.tsx` / `DocumentEditorOptions.tsx` / `DocumentSectionChecks.tsx` (970 → 616 lines).
  - [x] `src/components/WorkspaceHome.tsx` → pure `buildNewWorkspaceItem` / `cloneWorkspaceItem` in `workspaceDefaults.ts` (+ 2 unit tests) and `WorkspaceNewMenu.tsx` / `WorkspaceLibraryToolbar.tsx` (1,004 → 752 lines).

---

## Known Bug Backlog

All Milestone 5 and live smoke-test bugs are resolved and verified. No open bugs are currently logged.
