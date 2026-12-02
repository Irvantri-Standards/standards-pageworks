# ROADMAP.md — Standards Pageworks

## Completed Milestones (Do Not Regress)

- [x] **Milestone 1 — Workspace Library & Theming**: Offline-first Workspace Library (`WorkspaceHome.tsx`), desktop file-explorer multi-selection (`workspaceSelection.ts`), context menus, right preview rail (`WorkspacePreviewRail.tsx`), `.pageworks.json`/`.md`/`.html` file import, JSON backup export, and 4-mode theming (`light`, `irvantri`, `dark`, `system`).
- [x] **Milestone 2 — Formal Document Editor & Preflight**: Structured A4 authoring (`DocumentEditor.tsx`, `DocumentOutlineRail.tsx`, `DocumentSectionPanels.tsx`), live `single`/`scroll`/`spread` A4 preview (`A4PreviewPane.tsx`), command palette (`Cmd/Ctrl+K`), and live E01/E02/E05/C02/C04 preflight checks with inline quick-fixes.
- [x] **Milestone 3 — 16:9 Presentation Editor**: Slide deck editor (`PresentationEditor.tsx`) with 7 normative slide layouts (`Title Cover`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), speaker notes, live 16:9 preview, and E04 preflight checks.
- [x] **Milestone 4 — Scoped Print-to-PDF & ISO 32000-1 Finishing**: One-click scoped print (`A4 portrait`, `216mm × 303mm` Press 3 mm bleed, `960px × 540px` 16:9 deck), `Include in PDF` section filtering, Step 2 `pdf-lib` ISO 32000-1 metadata + `/Lang` + `/Outlines` bookmark finishing (`pdfFinish.ts`), and local `.pageworks.json` / `.md` exports (`exportFiles.ts`).

---

## Active Milestone — Milestone 5: Stabilization & Data Integrity (Immediate Focus)

Resolve the five data-integrity, rendering, and validation bugs identified in the static audit:

- [x] **BUG-01**: Fix storage identity collision on duplicated documents/decks (`cloneWorkspaceItem` in `src/components/WorkspaceHome.tsx` + lookup-by-code fallback in `src/utils/storage.ts`).
- [x] **BUG-02**: Fix deleted Formal Document resurrection from `DRAFT_KEY` when reloading the library (`src/utils/storage.ts` + deletion handlers in `src/components/WorkspaceHome.tsx`).
- [x] **BUG-03**: Fix A4 Markdown table headers and multi-column rendering (`renderMarkdownToA4Nodes` in `src/components/A4PreviewPane.tsx`).
- [ ] **BUG-04**: Validate revision history row calendar dates using `isValidCalendarIsoDate` instead of regex-only `ISO_DATE_RE` (`src/utils/preflight.ts`).
- [ ] **BUG-05**: Validate imported JSON payloads strictly (reject malformed or unsupported files with clear user-facing errors instead of silent fallback defaults) and surface `localStorage` quota errors (`src/utils/storage.ts`).

---

## Planned Future Milestones

- [ ] **Milestone 6 — Package Hygiene & Component Modularization**:
  - Add an explicit `"test"` script in `package.json` running all `src/utils/*.test.ts` suites via `tsx`.
  - Rename `package.json` `"name"` from `"react-example"` to a project-accurate identifier.
  - Prune unused dependencies from `package.json` (e.g., unused server/AI/icon packages not imported by the client bundle).
  - Modularize oversized UI components (`WorkspaceHome.tsx`, `DocumentSectionPanels.tsx`, `DocumentEditor.tsx`, `PresentationEditor.tsx`, `A4PreviewPane.tsx`, `ExportDialog.tsx`) into focused sub-components without changing visual output.

---

## Known Bug Backlog

Track each stabilization item individually across focused handoffs:

- [x] **BUG-01 — Duplicated item storage identity collision**
  - **Files**: `src/components/WorkspaceHome.tsx` (`cloneWorkspaceItem`), `src/utils/storage.ts` (`loadWorkspaceLibrary`, `saveActiveFormalDraft`, `savePresentationItem`)
  - **Issue**: `saveActiveFormalDraft`, `savePresentationItem`, and `loadWorkspaceLibrary` match items by `it.id === docId` **or** `(it.mode === ... && it.code === code)`. Duplicated items sharing or inheriting a code (or matching an existing code) can overwrite another document/deck in storage.
- [x] **BUG-02 — Deleted Formal Document resurrection from `DRAFT_KEY`**
  - **Files**: `src/utils/storage.ts` (`DRAFT_KEY`, `loadWorkspaceLibrary`), `src/components/WorkspaceHome.tsx` (`handleDeleteItems`)
  - **Issue**: Deleting the last-opened Formal Document removes it from `LIBRARY_KEY`, but `DRAFT_KEY` (`pageworks-formal-doc-draft-v1`) is not cleared, causing `loadWorkspaceLibrary()` to re-insert the deleted document on reload or next editor save.
- [x] **BUG-03 — A4 Markdown table header & multi-column rendering**
  - **Files**: `src/components/A4PreviewPane.tsx` (`renderMarkdownToA4Nodes`)
  - **Issue**: Markdown pipe tables in A4 preview need proper `<thead>` header distinction (splitting on the delimiter row) and full multi-column rendering rather than dropping/misaligning columns or treating headers as body rows.
- [ ] **BUG-04 — Revision history calendar date validation**
  - **Files**: `src/utils/preflight.ts` (`runDocumentPreflight`)
  - **Issue**: Revision history rows currently check `ISO_DATE_RE.test(row.date.trim())` (accepting impossible calendar dates like `2026-02-31`) instead of `isValidCalendarIsoDate(row.date.trim())`.
- [ ] **BUG-05 — Strict JSON import validation & `localStorage` quota error surfacing**
  - **Files**: `src/utils/storage.ts` (`parseImportedFiles`, `saveWorkspaceLibrary`, `saveActiveFormalDraft`, `savePresentationItem`)
  - **Issue**: Invalid `.json` files are silently caught and imported as empty default documents, and `localStorage.setItem` errors (e.g., `QuotaExceededError`) are silently ignored rather than surfaced to the user.
