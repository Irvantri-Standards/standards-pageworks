# HANDOFF.md — Active Session Baton

> Rolling current-state baton shared across **Antigravity, Claude, Gemini, and Google AI Studio**.
> Overwrite this file (keep under ~50 lines) at task/PR completion or before switching platforms mid-task.
> Macro milestones live in [`ROADMAP.md`](./ROADMAP.md); durable architectural trade-offs live in [`DECISIONS.md`](./DECISIONS.md).

- **Last Updated:** 2026-12-03
- **Active Branch / PR:** `claude/project-thread-hjchk7` → PR for **Maintenance: split `WorkspaceHome.tsx`** (last of the four backlog split PRs)
- **Current Status:** Milestone 7 complete and live. Working through the **Maintenance & Modularization Backlog** in `ROADMAP.md`, one file per PR. `storage.ts` (PR #14), `A4PreviewPane.tsx` and `DocumentEditor.tsx` splits done; `WorkspaceHome.tsx` split implemented and verified locally (unit tests, Playwright E2E + print, scripted new/sample/filter/sort/duplicate/delete walkthrough); awaiting PR review, CI, and merge. This clears the Maintenance & Modularization Backlog.

## Recently Completed
- **Maintenance — `src/components/WorkspaceHome.tsx` modularization (1,004 → 752 lines):**
  - Pure `buildNewWorkspaceItem` and `cloneWorkspaceItem` moved to `src/utils/workspaceDefaults.ts` (2 new tests in `workspace.test.ts`); `LibraryStats` type exported from `workspace.ts`.
  - New `WorkspaceNewMenu.tsx` (`#new-document-popover`) and `WorkspaceLibraryToolbar.tsx` (stats + Format/Status/Sort selects), markup unchanged.
- **Maintenance — `src/components/DocumentEditor.tsx` modularization (970 → 616 lines):**
  - New pure `src/utils/documentSections.ts` + `documentSections.test.ts` (12 tests): `renumberChapters`, `reorderSections`, `moveSection`, `duplicateChapterAt`, `removeSection`, `insertNewChapter`, `insertAppendix`, `applyBodyLineFix` (table source / demote H1 / SVG sanitize quick-fixes). Editor handlers now call these; same results.
  - New `DocumentEditorTopBar.tsx` (chrome bar, markup unchanged), `DocumentEditorOptions.tsx` (popover now owns its open state + outside-click/Escape close), `DocumentSectionChecks.tsx` (checks strip; expanded state stays in the editor).
  - `AGENTS.md` §4 test list (now 14 suites), `ARCHITECTURE.md`, `ROADMAP.md` updated.
- **Maintenance — `src/components/A4PreviewPane.tsx` modularization (code moved verbatim, 1,207 → 356 lines):**
  - New `A4MarkdownRenderer.tsx`: `renderMarkdownToA4Nodes`, inline Markdown/xref rendering, tables, `LandscapeTableStage`.
  - New `A4SheetContent.tsx`: per-sheet content shared by the pane, `ExportDialog` print output (`#print-export-root`), and `WorkspacePreviewRail`.
  - `ExportDialog` / `WorkspacePreviewRail` import `A4SheetContent` directly, so the pane itself now ships in the lazy `DocumentEditor` chunk (main `index` 414.6 → 406.1 kB).
- **Maintenance — `src/utils/storage.ts` modularization (behavior-preserving, code moved verbatim):**
  - `storage.ts` (~265 lines): `localStorage` keys, write-error reporting, library/draft/presentation persistence, palette MRU. Re-exports the two modules below so every existing `../utils/storage` import (App, editors, WorkspaceHome, tests) is unchanged.
  - New `workspaceDefaults.ts`: default sections/cover/rows, sample seeds, `buildNewPresentationDraft`, `buildFormalDraftForItem`, `generateUniqueCopyCode`, `formatTimestamp`.
  - New `workspaceImport.ts`: strict `.json` / `.pageworks.json` / `.md` / `.txt` / `.html` import validation (`parseImportedFilesDetailed`, `parseImportedFiles`).
  - `ARCHITECTURE.md` §2/§5 and `ROADMAP.md` backlog sub-checklist updated.

## Next Recommended Task
- Merge this PR after CI + Browser E2E pass (no UI change; live smoke optional but recommended).
- Maintenance backlog is clear after this PR. Candidates for next: marquee-selection mouse handling in `WorkspaceHome.tsx` as a hook, lazy-loading `workspaceImport.ts`, or define Milestone 8.
- Cloudflare branch-preview failure (no `previews` block, no Wrangler config in repo): Owner chose to **skip for now** (2026-12-03); harmless.

## Verification Baseline
- `npm run check` components: `tsc --noEmit` 0 errors, 90/90 unit tests across 14 suites, 4 JS chunks `< 500 kB` (main `index` ~406 kB), 118 buttons with 100% `focus-visible:outline`, 4 repo skills.

## Open Questions / Gotchas
- `E05 §5.6.4` connectors are **Deep Navy** (preset follows the standard); raise upstream first if that should change (`REC-A04-031`).
- Main chunk headroom is ~94 kB; `workspaceImport.ts` is now isolated and could be lazy-loaded (it is only used on file import) in a later handoff if the main chunk grows.
