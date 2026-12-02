# ROADMAP.md — Standards Pageworks

## Completed Milestones (Do Not Regress)

- [x] **Milestone 1 — Workspace Library & Theming**: Offline-first Workspace Library (`WorkspaceHome.tsx`), desktop file-explorer multi-selection (`workspaceSelection.ts`), context menus, right preview rail (`WorkspacePreviewRail.tsx`), `.pageworks.json`/`.md`/`.html` file import, JSON backup export, and 4-mode theming (`light`, `irvantri`, `dark`, `system`).
- [x] **Milestone 2 — Formal Document Editor & Preflight**: Structured A4 authoring (`DocumentEditor.tsx`, `DocumentOutlineRail.tsx`, `DocumentSectionPanels.tsx`), live `single`/`scroll`/`spread` A4 preview (`A4PreviewPane.tsx`), command palette (`Cmd/Ctrl+K`), and live E01/E02/E05/C02/C04 preflight checks with inline quick-fixes.
- [x] **Milestone 3 — 16:9 Presentation Editor**: Slide deck editor (`PresentationEditor.tsx`) with 7 normative slide layouts (`Title Cover`, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off`), speaker notes, live 16:9 preview, and E04 preflight checks.
- [x] **Milestone 4 — Scoped Print-to-PDF & ISO 32000-1 Finishing**: One-click scoped print (`A4 portrait`, `216mm × 303mm` Press 3 mm bleed, `960px × 540px` 16:9 deck), `Include in PDF` section filtering, Step 2 `pdf-lib` ISO 32000-1 metadata + `/Lang` + `/Outlines` bookmark finishing (`pdfFinish.ts`), and local `.pageworks.json` / `.md` exports (`exportFiles.ts`).
- [x] **Milestone 5 — Stabilization & Data Integrity**: Resolved `BUG-01` through `BUG-05` (strict `docId` storage identity & unique copy codes, `DRAFT_KEY` pruning on delete, A4 Markdown table headers & multi-column rendering, revision calendar date validation, strict JSON import validation, and `localStorage` quota error banner), plus removed bottom status bars across both editors.

---

## Active Milestone — Milestone 6: Package Hygiene & Component Modularization (Immediate Focus)

- [x] Add an explicit `"test"` script in `package.json` running all `src/utils/*.test.ts` suites via `tsx`.
- [x] Rename `package.json` `"name"` from `"react-example"` to `"standards-pageworks"`.
- [x] Prune unused dependencies from `package.json` (`@google/genai`, `dotenv`, `express`, `lucide-react`, `motion`, `autoprefixer`, `esbuild`, `@types/express`) and ignore `package-lock.json` in `.gitignore`.
- [x] Fix scoped print cleanup lifecycle (`exportFiles.ts`) to clean up on `afterprint` / print media exit without a premature timeout, and extend E05 §5.2.2 `# Heading` preflight validation to all `app*` appendices (`preflight.ts`).
- [x] Expand A4 Markdown rendering (bullets, ordered lists, italics, inline code, footnotes, local figures) in `A4PreviewPane.tsx` and multi-column `Comparison Table` rendering in `PresentationEditor.tsx` (`markdownInline.ts`).
- [x] Consolidate all UI icons into Heroicons v2.0 (24×24 outline) inside `src/components/Icons.tsx`, remove all stray inline `<svg>` tags, align off-token utility classes, and codify Heroicons v2.0 in `DESIGN.md` / `AGENTS.md`.
- [x] Code-split `DocumentEditor`, `PresentationEditor`, and `pdfFinish` (`pdf-lib`) via dynamic imports (`App.tsx`, `ExportDialog.tsx`, `PresentationEditor.tsx`) to shrink the initial JS bundle.
- [x] Modularize `PresentationEditor.tsx` by extracting `SlideSheetBody.tsx` and `PresentationExportDialog.tsx` without changing visual output.
- [x] Modularize `DocumentSectionPanels.tsx` by extracting `DocumentCoverPanel.tsx` and `DocumentStructuredPanels.tsx` without changing visual output.
- [x] Modularize `WorkspaceHome.tsx` by extracting `WorkspaceSidebarRail.tsx` and `WorkspaceContextMenu.tsx` without changing visual output.
- [ ] Modularize remaining oversized UI components (`DocumentEditor.tsx`, `A4PreviewPane.tsx`, `ExportDialog.tsx`) into focused sub-components without changing visual output.

---

## Known Bug Backlog

All Milestone 5 bugs (`BUG-01` through `BUG-05`) are resolved and covered by unit tests in `src/utils/*.test.ts`. No open bugs are currently logged.
