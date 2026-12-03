# ROADMAP.md — Standards Pageworks

## Completed Milestones (Do Not Regress)

- [x] **Milestone 1 — Workspace Library & Theming**: Offline-first Workspace Library (`WorkspaceHome.tsx`), desktop file-explorer multi-selection (`workspaceSelection.ts`), context menus, right preview rail (`WorkspacePreviewRail.tsx`), `.pageworks.json`/`.md`/`.html` file import, JSON backup export, and 4-mode theming (`light`, `irvantri`, `dark`, `system`).
- [x] **Milestone 2 — Formal Document Editor & Preflight**: Structured A4 authoring (`DocumentEditor.tsx`, `DocumentOutlineRail.tsx`, `DocumentSectionPanels.tsx`), live `single`/`scroll`/`spread` A4 preview (`A4PreviewPane.tsx`), command palette (`Cmd/Ctrl+K`), and live E01/E02/E05/C02/C04 preflight checks with inline quick-fixes.
- [x] **Milestone 3 — 16:9 Presentation Editor**: Slide deck editor (`PresentationEditor.tsx`) with 7 normative slide layouts (`Title Cover`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), speaker notes, live 16:9 preview, and E04 preflight checks.
- [x] **Milestone 4 — Scoped Print-to-PDF & ISO 32000-1 Finishing**: One-click scoped print (`A4 portrait`, `216mm × 303mm` Press 3 mm bleed, `960px × 540px` 16:9 deck), `Include in PDF` section filtering, Step 2 `pdf-lib` ISO 32000-1 metadata + `/Lang` + `/Outlines` bookmark finishing (`pdfFinish.ts`), and local `.pageworks.json` / `.md` exports (`exportFiles.ts`).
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
- [ ] **M7-04D — Dead-Code Pruning & Modularization**: Prune orphaned left-rail exports in `src/utils/workspace.ts` and extract `WorkspaceLibraryTable.tsx` from `WorkspaceHome.tsx`.
- [ ] **M7-05 — Next Authoring Capabilities**: Define follow-up authoring upgrades (e.g., drag-and-drop local image embedding for E05 §5.6.2 figures, reusable templates, or additional exports).

---

## Known Bug Backlog

All Milestone 5 and live smoke-test bugs are resolved and verified. No open bugs are currently logged.
