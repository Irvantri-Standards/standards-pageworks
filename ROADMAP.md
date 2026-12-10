# ROADMAP.md — Standards Pageworks

## Completed Milestones (Do Not Regress)

- [x] **Milestone 1 — Workspace Library & Theming**: Offline-first Workspace Library (`WorkspaceHome.tsx`), desktop file-explorer multi-selection (`workspaceSelection.ts`), context menus, right preview rail (`WorkspacePreviewRail.tsx`), `.pageworks.json`/`.md`/`.html` file import, JSON backup export, and 4-mode theming (`light`, `irvantri`, `dark`, `system`).
- [x] **Milestone 2 — Formal Document Editor & Preflight**: Structured A4 authoring (`DocumentEditor.tsx`, `DocumentOutlineRail.tsx`, `DocumentSectionPanels.tsx`), live `single`/`scroll`/`spread` A4 preview (`A4PreviewPane.tsx`), command palette (`Cmd/Ctrl+K`), and live E01/E02/E05/C02/C04 preflight checks with inline quick-fixes.
- [x] **Milestone 3 — 16:9 Presentation Editor**: Slide deck editor (`PresentationEditor.tsx`) with 7 normative slide layouts (`Title Cover`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), speaker notes, live 16:9 preview, and E04 preflight checks.
- [x] **Milestone 4 — Scoped Print-to-PDF & ISO 32000-1 Finishing**: One-click scoped print (`A4 portrait`, `230mm × 317mm` Press 3 mm bleed with `10 mm` trim inset & corner crop marks, `960px × 540px` 16:9 deck), `Include in PDF` section filtering, Step 2 `pdf-lib` ISO 32000-1 metadata + `/Lang` + `/Outlines` bookmark + `TrimBox`/`BleedBox` finishing (`pdfFinish.ts`), and local `.pageworks.json` / `.md` exports (`exportFiles.ts`).
- [x] **Milestone 5 — Stabilization & Data Integrity**: Resolved `BUG-01` through `BUG-05` (strict `docId` storage identity & unique copy codes, `DRAFT_KEY` pruning on delete, A4 Markdown table headers & multi-column rendering, revision calendar date validation, strict JSON import validation, and `localStorage` quota error banner), plus removed bottom status bars across both editors.
- [x] **Milestone 6 — Package Hygiene, Fidelity & Modularization**: Added `npm test` (29 tests across 7 suites), pruned unused dependencies & synced `bun.lock`, fixed print cleanup lifecycle & `app*` appendix H1 preflight, expanded A4 Markdown & multi-column slide tables, standardized all UI icons to Heroicons v2.0, code-split editors & `pdf-lib` (367 kB main chunk), modularized `PresentationEditor.tsx`, `DocumentSectionPanels.tsx`, and `WorkspaceHome.tsx`, fixed `Code` column truncation, added `README.md`, cleared Vite 8 `__dirname` warning, and cleaned `metadata.json`.

---

## Active Milestone — Milestone 7: Studio Launchpad & Authoring Upgrades

- [x] **M7-01 — Scroll-Driven Morphing Studio Launchpad**: Implement `WorkspaceLaunchpadHeader.tsx`, `WorkspaceLaunchpadArt.tsx`, and unit-tested `launchpadMorph.ts` with wide-screen decorative A4/16:9 artwork, FLIP scroll morphing into a 56px sticky bar, and Light/Irvantri/Dark theme support.
- [x] **M7-02 — Full-Width Studio Launchpad Homepage Parity**: Remove `WorkspaceSidebarRail.tsx` in favor of the full-width morphing Studio Launchpad (brand eyebrow, fluid headline, 3 fading trust badges, `w-[270px]` wide-screen A4/16:9 art, centered 3-column 56px sticky bar), inline format filter underline tabs, and compact starter samples inside the `+ New Document` menu.
- [x] **M7-03A — Homepage Explorer Header, Filter Dropdowns & Preview Edge Toggle**: Integrate inline stats on the left and Format, Status, and Sort dropdowns on the right inside the rounded library card header (with item counts and color-coded status count badges in dropdown options), decouple row `⋮` context menus from preview rail visibility, and add a dedicated right-edge symbol-only preview toggle button.
- [x] **M7-03B — Global Design System Polish (Scrollbars & Focus Rings)**: Apply the Standards Design subtle 8px/4px `scrollbar-gutter: stable` scrollbars across Light/Irvantri/Dark modes and tighten focus rings site-wide.
- [x] **M7-03C — Dropdown Standardization & Editor Panel Header Parity**: Standardize dropdown width, symmetrical alignment, spacing, and `Add section` popover anchoring, and align Document Editor left/right panel headers and icon sizes.
- [x] **M7-04A — Critical Visual Fixes & 100% Focus-Ring Coverage**: Fixed A4 running header collision, hero `Import file…` truncation, Dark-mode `Export` badge contrast, full check-message wrapping in `WorkspacePreviewRail` and `CommandPaletteDialog`, centered dropdown alignment with edge clamping, and achieved 0 buttons missing `focus-visible:outline`.
- [x] **M7-04B — Codified Alignment/Width/Height Standard, Token Unification & Differentiated Irvantri Theme**: Codified the 3-tier desktop height scale, centered dropdown rule, `w-5 h-10` edge tabs, 3 elevation tokens, unified `Export JSON` & casing across all views/dialogs, mirrored `Slide Preview` header (`1/N` | `Slide Preview`), and differentiated Irvantri Mode (`#EEF4FC` canvas, `#E6EFFB` rails, `#073A7A` cobalt hero).
- [x] **M7-04C — Presentation Editor Parity**: Extracted `PresentationOutlineRail.tsx` with drag-to-reorder slides, `⋮` slide action menu, central-edge auto-hide tabs & drag resizers on both rails, and `Ctrl+K` slide command palette.
- [x] **M7-04D — Dead-Code Pruning & Modularization**: Prune orphaned left-rail exports in `src/utils/workspace.ts` and extract `WorkspaceLibraryTable.tsx` from `WorkspaceHome.tsx`.
- [x] **M7-05A — Local Image Upload & Drag-and-Drop Figure Embedding (`E05 §5.6.2`)**: Add drag-and-drop and file-picker figure insertion in the Document Editor enforcing the `PNG`/`JPEG`/`SVG` allowlist, `170 mm` width cap, side-by-side layout, and `300 ppi` / digital-only press export blocking without altering existing editor chrome.
- [x] **M7-05B — Rotated `{landscape}` Wide Tables on Portrait A4 (`E05 §5.4.8`)**: Support `{landscape}` table captions that render wide tables rotated `90°` counter-clockwise inside a `222 mm × 170 mm` printable region on a portrait A4 page for consistent duplex/press output.
- [x] **M7-05C — Auto-Numbered `{#id}` Cross-References (`E05 §5.7.2`)**: Support `{#id}` anchors on headings, tables, and figures with live-numbered cross-references (`Section N`, `Table N`, `Figure N`) and missing-target / duplicate-ID preflight blocks.
- [x] **M7-05D — Normative Diagram SVG Preset & Validation (`E05 §5.6.4`, `B05 §5.2.1`)**: Added unit-tested `diagramSvg.ts` (parse → allowlist re-serialize) that strips scripts, event handlers, `<foreignObject>`, `SMIL`, external references, embedded `<image>`, and off-palette colors; preview/print render only the stripped `SVG`, preflight raises an `E05 §5.6.4` Export Block with a one-click sanitize fix, and a new `Diagram (SVG, normative preset)` slash item applies the optional `1.5 px` `#5F6C7E` / `4 px` / `#FFFFFF` node, single `#092B55` emphasized node, `1.5 px` Deep Navy arrowed connector, and `9 pt` Noto Sans label preset.

---

## Planned — Milestone 8: Flowing-Pagination Completion & Chrome Options

- [ ] **M8-01 — Line-Level Paragraph Splitting (`orphans`/`widows: 2`)** (#183): Split a paragraph taller than the remaining body box at the rendered-text-line level instead of moving it whole to the next page, enforcing a 2-line minimum on both sides of the split (`ADR 0008` Consequence).
- [ ] **M8-02 — Page-Foot Footnotes** (#184): Move `[^id]:` footnote text out of its Markdown source position into the footer of the page its `[^id]` reference lands on after pagination, reserving footnote height against the page's body-box capacity (`ADR 0008` Consequence, `E05 §5.7.1`–`§5.7.2`).
- [ ] **M8-03 — `E02 §5.3.3` Review Watermark** (#185): Optional, status-gated diagonal Border Default watermark for Non-Approved documents, with a contrast-floor preflight check and automatic removal at `Approved` (`E02 §5.3.4`).
- [ ] **M8-04 — Running-Header Section-Name Toggle** (#186): Per-document toggle (default on) for the running header's current-section label, already supported by `A4PageFrame`'s optional `sectionName` prop.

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
