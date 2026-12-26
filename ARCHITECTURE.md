# ARCHITECTURE.md — Standards Pageworks

## 1. Tech Stack

- **UI Runtime**: React `19.0.1` + React DOM `19.0.1`
- **Language**: TypeScript (`tsc --noEmit` via `npm run lint`)
- **Bundler / Dev Server**: Vite `8.3.0` (`@vitejs/plugin-react`), serving on port `3000` (`npm run dev`)
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`, `@import "tailwindcss";` in `src/index.css`)
- **Client-Side PDF Finishing**: `pdf-lib` (`^1.17.1`) for ISO 32000-1 metadata, `/Lang`, and `/Outlines` bookmark injection
- **Unit Testing**: Node built-in `node:test` + `node:assert/strict`, executed via `npm test` (`tsx --test src/utils/*.test.ts`)
- **Deployment Target**: Offline-first static client SPA deployed on Cloudflare Workers / Pages (`https://standards-pageworks.haryirfantri.workers.dev/`, `bun run build` → `dist/`, with the `copy-unbundled-src-assets` plugin copying an optional src/assets folder into dist/src/assets)

---

## 2. Folder & Module Ownership

| Path | Ownership & Responsibilities |
| --- | --- |
| `src/main.tsx` | React DOM bootstrap mounting `<App />` into `#root`. |
| `src/App.tsx` | Root view router (`home` \| `document` \| `presentation`), workspace library state (`items`), active `FormalDocumentDraft` / `PresentationDraft` handoff, system color-scheme listener (`prefers-color-scheme: dark`), theme cycling, and the shared `<ConfirmDialog />`. |
| `src/index.css` | Tailwind CSS v4 `@theme` design tokens, custom typography utilities, true-size `.a4-sheet` (`210 × 297 mm`) and fixed `.slide-sheet` scales, the `.pw-doc-*` formal document page frame (light paper colour tier, cover spine, edge strip, running header/footer, cover, back page), `irvantri` theme overrides, and `@media print` geometry rules. |
| `src/types/pageworks.ts` | Canonical TypeScript domain types (`ThemeMode`, `AuthoringMode`, `DocumentStatus`, `DocumentSection`, `DocumentCover`, `DistributionRow`, `RevisionRow`, `ContentsSettings`, `BackpageSettings`, `FormalDocumentDraft`, `SlideLayoutKind`, `SlideItem`, `PresentationDraft`, `WorkspaceItem`, `ConfirmDialogConfig`). |
| `src/components/` | UI views, rails, dialogs, preview panes, and custom SVG icons: `WorkspaceHome.tsx` (state, selection & handlers; `WorkspaceNewMenu.tsx`, `WorkspaceLibraryToolbar.tsx`, lazy-loaded `WorkspaceAssetsView.tsx`, `AssetInspectDialog.tsx`), `WorkspaceLibraryTable.tsx`, `WorkspaceLaunchpadHeader.tsx`, `WorkspaceLaunchpadArt.tsx`, `WorkspaceContextMenu.tsx`, `WorkspacePreviewRail.tsx`, `DocumentEditor.tsx` (state & layout; `DocumentEditorOptions.tsx`, `DocumentSectionChecks.tsx`), `WorkbenchSidebar.tsx`, `WorkbenchRightSidebar.tsx`, `WorkbenchPreflightPanel.tsx`, `EditorSidebarChrome.tsx` (`EditorCompactHeader`), `DocumentOutlineRail.tsx`, `DocumentAssetsPanel.tsx` (state & layout; `DocumentAssetsToolbar.tsx`, `DocumentAssetCard.tsx`, `DocumentAssetRenameField.tsx`, `DocumentAssetUsages.tsx`, `DocumentAssetMenu.tsx`), `AssetPickerPopover.tsx`, `DocumentSectionPanels.tsx`, `DocumentCoverPanel.tsx`, `DocumentStructuredPanels.tsx`, `A4PreviewPane.tsx` (pane chrome; page frame in `A4PageFrame.tsx`, hidden page-flow measurer in `A4FlowMeasurer.tsx`, sheet content in `A4SheetContent.tsx`, Markdown renderer in `A4MarkdownRenderer.tsx`), `PresentationEditor.tsx`, `PresentationOutlineRail.tsx`, `PresentationExportPanel.tsx`, `SlideSheetFrame.tsx`, `SlideSheetBody.tsx`, `DocumentExportPanel.tsx`, `CommandPaletteDialog.tsx`, `ConfirmDialog.tsx`, `CustomSelect.tsx`, `StatusBadge.tsx`, and `Icons.tsx`. |
| `src/hooks/` | Focused UI interaction hooks: `useWorkspaceMarquee.ts` (file-explorer marquee drag selection, viewport clamping, and unmount listener cleanup for `WorkspaceHome.tsx`), `useAssetMenu.ts` and `useAssetRename.ts` (actions menu and inline rename field of the Figures panel, with their focus return), `useCompactViewport.ts` (`< 1024 px` compact drawer breakpoint listener for editors), and `useDocumentAssets.ts` (Assets Manager `assetIndex` plus upload, insert-at-cursor, rename, replace, SVG sanitize/preset, delete, and clean-unused handlers for `DocumentEditor.tsx`). |
| `src/utils/` | Pure domain logic, preflight validators, Markdown table parsing, cross-reference indexing, local figure & asset helpers, normative diagram `SVG` sanitization & styling preset, print/export builders, `pdf-lib` finishing, `localStorage` persistence, and colocated `node:test` suites (`src/utils/*.test.ts`): `storage.ts` (persistence; re-exports `workspaceDefaults.ts` item factories incl. `buildNewWorkspaceItem` / `cloneWorkspaceItem`), `workspaceImport.ts` (lazy-loaded file import parsing), `workspaceAssets.ts` (global asset indexing, legacy migration, cross-document rename/replace/delete/cleanup, export bundling), `preflight.ts`, `markdownTable.ts`, `markdownInline.ts`, `crossReferences.ts`, `figures.ts`, `figureAssets.ts`, `diagramSvg.ts`, `launchpadMorph.ts`, `exportFiles.ts`, `pdfFinish.ts`, `workspace.ts`, `workspaceSelection.ts`, `theme.ts`, `documentSections.ts` (pure chapter/appendix list operations and line quick-fixes), `documentFrame.ts` (TPL-E01-06 page geometry, page roles, E02 status tones and banner text, cover metadata fields, Contents rows), `flowLayout.ts` (page-flow arithmetic: keep-with-next, repeated table headers, forced breaks, overflow flags, per-page footnote footer reservation), `footnotes.ts` (page-foot footnote definition/reference extraction and footer height composition), `coverFields.ts`, `snippets.ts`, `urlRoute.ts`, `dateRules.ts`, `statusTones.ts`, `previewZoom.ts`, `responsiveControl.ts`, `workbenchSidebar.ts`, and `workbenchRightSidebar.ts`. |
| `scripts/` & `tests/fixtures/` | Deterministic quality gates (`check-static.mjs`), upstream token sync (`sync-tokens.mjs`), deploy manifest writer (`write-build-info.mjs` → `dist/build-info.json`), Service Worker generator (`write-sw.mjs` → `dist/sw.js`), Playwright + `axe-core` + `@media print` E2E runner (`scripts/e2e/verify-pageworks.mjs`), and shared test fixtures (`tests/fixtures/`). |

---

## 3. Persistence & `localStorage` Keys

All application state is persisted client-side in `localStorage`. No network backend or external database is used.

| Constant | Key String | Owner Module | Purpose |
| --- | --- | --- | --- |
| `LIBRARY_KEY` | `pageworks-workspace-library-v1` | `src/utils/storage.ts` | Serialized `WorkspaceItem[]` array containing all Formal Documents and 16:9 Presentations in the workspace library. |
| `DRAFT_KEY` | `pageworks-formal-doc-draft-v1` | `src/utils/storage.ts` | Most recently saved `FormalDocumentDraft` snapshot, merged back into `loadWorkspaceLibrary()` and pruned automatically by `saveWorkspaceLibrary()` when deleted. |
| `WORKSPACE_ASSETS_KEY` | `pageworks-workspace-assets-v1` | `src/utils/storage.ts` | Shared workspace-wide `FigureAssetMap` library persisted across documents (see the unreadable-data rule below). |
| `PALETTE_MRU_KEY` | `pageworks-palette-mru-v1` | `src/utils/storage.ts` | Up to 8 most recently used command IDs for `CommandPaletteDialog.tsx`. |
| `THEME_KEY` | `pageworks-theme-v1` | `src/utils/theme.ts` | Selected `ThemeMode` (`light` \| `irvantri` \| `dark` \| `system`). |
| `ASSETS_VIEW_KEY` | `pageworks-assets-view-v1` | `src/utils/assetView.ts` | Selected file-explorer view (`list` \| `grid`) shared by Asset Manager and Insert Asset popover. |

**Concurrent editors (#373).** Each editor keeps the folio it opened or last saved. Before autosave, compare that content with the same folio in the latest library, including any newer document snapshot. A missing or changed folio blocks both writes for this editing session. Its latest local edits remain in memory across in-app navigation for JSON download and separate import. Download before closing or reloading. A storage event warns but never advances the editor’s base. Independent folios can still save. This check detects completed writes, not simultaneous writes between the check and the two localStorage operations.

**Full storage.** A refused library stays in this tab until a library load or save succeeds. A retry checks both stored values against their originals. If another tab changed either, saving pauses so the user can export before reloading. Closing the tab loses unsaved edits. A matching active draft replaces a saved document only when its timestamp is newer.

**Unreadable data.** When the library, active folio or figure store cannot be parsed, `storage.ts` copies it to its `CORRUPT_*_BACKUP_KEY`, or moves it there if a copy does not fit. A different earlier backup is kept, and the new one takes a numbered key such as `…-corrupt-v1-2`. If neither works, saves to that store are refused and the alert says saving is paused. An alert about a failed save stays until that store saves again. Refused work stays in memory and is saved when saving resumes. `PreservedDataNotice.tsx` lists the kept data on the workspace page for download and deletion.

**Release recovery** ([ADR 0052](docs/adr/0052-recover-from-missing-release-files.md)): a missing file is an uncached 404. `public/boot-recovery.js` refreshes app files and reloads when the app cannot start, and `loadOrRecover()` does the same for a lazily loaded view unless work is unsaved. Neither touches `localStorage`.

---

## 4. Data & Export Flow

1. **Startup**: `App.tsx` initializes `items` from `loadWorkspaceLibrary()` and `themeMode` from `getSavedTheme()`, applying theme classes via `applyThemeMode()`.
2. **Opening an Item**:
   - `Formal Document`: `buildFormalDraftForItem(item)` normalizes sections/settings, persists via `saveActiveFormalDraft()`, and renders `<DocumentEditor />`.
   - `16:9 Presentation`: Loads or initializes via `buildNewPresentationDraft()`, persists via `savePresentationItem()`, and renders `<PresentationEditor />`.
3. **Live Preflight**: `DocumentEditor` calls `runDocumentPreflight()` and `PresentationEditor` calls `runPresentationPreflight()` reactively on edits; results drive outline badges, inline fix buttons, and export gating.
4. **Scoped Print & PDF Finishing**:
   - Step 1 (`exportFiles.ts`): `getPrintableSections()` filters excluded sections (`distIncludePdf`, `revIncludePdf`, `backpageSettings.includeInPdf`), and `triggerScopedPrint(variant)` injects `#pw-dynamic-page-style` (`A4 portrait`, `230mm 317mm`, or `960px 540px`) + `html.pw-print-*` class before calling `window.print()`. Only `#print-export-root` inside `.pw-print-shell` prints.
   - Step 2 (`pdfFinish.ts`): User selects the browser-saved PDF; `finishPdfBytes()` loads it in `pdf-lib`, injects ISO 32000-1 metadata, `/Lang`, `/Outlines` bookmarks (`PageMode: UseOutlines`), and `TrimBox`/`BleedBox` on `230 × 317 mm` press sheets, and downloads the finished PDF via `downloadBlobFile()`.
5. **Local Backup & Import**:
   - Export uses `downloadJsonFile()` / `downloadTextFile()` with `sanitizeFilenamePart()` and deferred `URL.revokeObjectURL` cleanup.
   - Import dynamically loads `src/utils/workspaceImport.ts` (`parseImportedFilesDetailed()` / `parseImportedFiles()`) supporting `.pageworks.json` / `.json` (library bundles, single wrapped `WorkspaceItem`, raw `FormalDocumentDraft`, raw `PresentationDraft`), `.md`, `.txt`, and `.html`.
   - Restoring folios preserves unused IDs and gives each collision a separate ID and a visible restored-copy name. Batch restores reserve all original IDs before allocating new ones. The library loader also repairs existing duplicate IDs. It keeps an unmatched active draft snapshot separately when its former ID belongs to multiple folios and prunes the redundant snapshot only after the repaired library is saved.
6. **Code-Splitting & Print DOM Invariants**:
   - **Lazy Loading**: `DocumentEditor` and `PresentationEditor` are loaded via `React.lazy` in `src/App.tsx`, `src/utils/pdfFinish.ts` (`pdf-lib`) is dynamically imported inside `DocumentExportPanel.tsx` and `PresentationExportPanel.tsx` only on Step 2 finishing, and `src/utils/workspaceImport.ts` is dynamically imported inside `WorkspaceHome.tsx` only on file import—keeping the initial bundle under Vite's 500 kB chunk budget.
   - **Print Hierarchy**: `#print-export-root` **must** remain a direct child of `.pw-print-shell` (rendered via `DocumentPrintRoot` in `DocumentExportPanel.tsx` and `PresentationPrintRoot` in `PresentationExportPanel.tsx`), because `@media print` hides `.pw-print-shell > :not(#print-export-root)`.

---

## 5. Protected Working Areas

The following files are verified, stable building blocks. **Do not modify them unless an active handoff explicitly puts them in scope:**

- `vite.config.ts` — Contains required `copy-unbundled-src-assets` production plugin and `DISABLE_HMR` server guards.
- `src/utils/pdfFinish.ts` — Verified ISO 32000-1 metadata, `/Lang`, and `/Outlines` bookmark writer (`pdf-lib`).
- `src/utils/workspaceSelection.ts` — Unit-tested pure explorer selection state machine (click, Shift range, Ctrl/Cmd toggle, marquee geometry, reconciliation).
- `src/utils/theme.ts` — Verified 4-mode theme persistence and DOM class/attribute application.
- `src/components/ConfirmDialog.tsx` — Shared modal confirmation dialog replacing native browser dialogs.
- `src/components/CustomSelect.tsx` — Accessible custom listbox dropdown used across Workspace, Editors, and Export dialogs.
- `src/components/StatusBadge.tsx` — Controlled semantic status badge mapping all 6 `DocumentStatus` values.
- `src/components/CommandPaletteDialog.tsx` — Keyboard-driven `Cmd/Ctrl+K` quick-jump and MRU command palette.
- `src/utils/storage.ts` — Unit-tested `localStorage` persistence, strict `docId` identity matching, `DRAFT_KEY` pruning, and quota error reporting (re-exports `workspaceDefaults.ts`).
- `src/utils/workspaceDefaults.ts` & `src/utils/workspaceImport.ts` — Pure workspace item factories/sample seeds and lazy-loaded strict JSON/Markdown/HTML import validation split out of `storage.ts`, covered by `storage.test.ts` and `exportFiles.test.ts`.
- `src/utils/markdownTable.ts` — Unit-tested Markdown pipe table parser (headers, alignments, normalized multi-column rows).
- `src/utils/preflight.ts` — Unit-tested E01/E02/E04/E05/C02/C04 normative preflight engine.
- `src/utils/markdownInline.ts` — Unit-tested inline Markdown tokenizer, local-image E05 §5.6.2 guard, and multi-column slide comparison table parser.
- `src/utils/launchpadMorph.ts` — Unit-tested FLIP scroll progress, easing, and snap math for the Studio Launchpad.
- `src/components/WorkspaceLaunchpadHeader.tsx` & `src/components/WorkspaceLaunchpadArt.tsx` — Verified full-width morphing Studio Launchpad header (`Standards Pageworks` hero → `Pageworks` 56px sticky bar) and wide-screen A4/16:9 artwork.
- `src/components/WorkspaceLibraryTable.tsx` — Extracted file-explorer library table, mobile selection bar, empty states, and marquee overlay.
- `src/components/PresentationOutlineRail.tsx` — Mirrored slide outline rail with drag-to-reorder and `⋮` action popover inside `WorkbenchSidebar.tsx`.

---

## 6. Inspection Reports & Defect Taxonomy (G03)

Repository-backed **Inspections** follow `G03 (v1.3.0)` ([ADR 0042](docs/adr/0042-adopt-g03-v120-platform-neutral-execution.md), [ADR 0049](docs/adr/0049-target-current-standards-editions.md)) and `TPL-G03-01` (`G03 (v1.3)`) using the workflow in [`.agents/skills/inspection-report/SKILL.md`](.agents/skills/inspection-report/SKILL.md):

- **Planning and execution** — The [Pilot 1 draft package](docs/audits/framework/pilot1-freeze-draft/README.md) binds proposed checks to a specific revision. Verify the subject, current scope and authorization in [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) before execution. Draft inputs and pending dispositions do not establish a pass or a finding.
- **Platform-neutral execution & batch attribution (`G03 §5.3.5`, `§5.7.7`):** Authorized inspection runs define execution eligibility by required operations (`G01 §5.2.1`–`§5.2.3`) and pinned subject, scope, trust, and toolchain preconditions rather than locking execution to one platform unless the Approver restricts it. Each multi-platform or delegated-CI batch discloses its canonical platform, execution mode (`EXEC:local` or `EXEC:delegated` with CI run ID, attempt, and subject SHA), verified tool/browser versions, and baseline OS/browser deltas; per-batch preflights verify readiness only (`G01 §5.2.21`). Automated execution (`scripts/inspection-exec/run.mjs`, [ADR 0036](docs/adr/0036-inspection-execution-prototype.md)) emits raw evidence with `accepted: false` and `dispositions: null`.
- **Opaque off-repository / restricted evidence (`G03 §5.6.5`, `G01 §5.5.11`):** Reference off-repository or `restricted` evidence in tracked public files solely via opaque handles carrying raw-byte `SHA-256` digest, byte length, media type, classification (`public-sanitized` or `restricted`), and plain-language access requirement—never private storage IDs, personal emails, bearer URLs, or credentials (`H02 §5.3.2`). Public CI workflows fail closed on `restricted` executors.
- **Review & closure independence (`G03 §5.7.5`–`§5.7.7`):** Record self-re-review under `G03 §5.7.6`. Track `§5.7.5` closure independence per finding and per remediation PR: the canonical platform that authored a finding's fix PR SHALL NOT act as the sole `§5.7.5` closure confirmer for that finding.
- **Report location & metadata (`G03 §5.8.2`–`§5.8.3`):** Product inspection reports live at `docs/audits/YYYY-MM-DD-<scope>-inspection-report.md`, carrying `Activity: Inspection` in YAML frontmatter and Section 1 Metadata rather than in directory names. Baseline UI & UX inspection report: [`docs/audits/2026-12-07-ui-ux-inspection-report.md`](docs/audits/2026-12-07-ui-ux-inspection-report.md).
- **Published 10-class UI defect taxonomy (`G03 §5.5.4`):**
  1. `Layout & Alignment Parity`
  2. `Clipping & Overflow`
  3. `Control Sizing & Touch Targets`
  4. `Broken CSS & Token Resolution`
  5. `Accessibility & Focus`
  6. `Nomenclature & Terminology`
  7. `Typography & Monospace Boundary`
  8. `Dead Code & Drift`
  9. `Performance & Build`
  10. `Security & Supply Chain`
- **Cadence & automation:** Declared as `annually` in [`AGENTS.md`](AGENTS.md) and mirrored in `standards-design/08_Tools/product-inspections.json`; deterministic inspection checks (`T1`–`T6`) run in PR-blocking CI (`scripts/check-static.mjs`, `scripts/e2e/verify-pageworks.mjs`, and shrinking ratchets in `scripts/baselines/`).
