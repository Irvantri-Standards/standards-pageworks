# 0060. Keep the Command Palette in the sidebar

- **Status:** Accepted
- **Date:** 2026-12-26
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Amends:** [0022](0022-nomenclature-standardization.md), only in what `Command Palette` describes. The term stays a proper name.
- **Context:** `GLOSSARY.md` §4 called the `Command Palette` a modal. The editors open a search and action list inside the left sidebar instead. The modal `CommandPaletteDialog.tsx` and the notice `DocumentSectionChecks.tsx` were not imported anywhere. Finding `PW-INSP-20261207-O07` asked for a decision.
- **Decision:**
  1. The `Command Palette` is the search and action list in the editor sidebar (`WorkbenchSidebar.tsx`). The glossary and documents say so.
  2. Both unused components are deleted. `CommandPaletteDialog.tsx` leaves the list of protected files.
- **Rationale:** The sidebar search is what people use today. A second palette would duplicate it.
- **Alternatives:** Connecting the modal was rejected, because it would add a second search with its own behavior.
- **Consequence:** Nothing changes for people who use the app. The storage key `pageworks-palette-mru-v1` and its two functions in the protected `storage.ts` stay, unused.
- **To undo:** Revert the pull request.
- **Tracking:** [Issue #428](https://github.com/Irvantri-Standards/standards-pageworks/issues/428)
