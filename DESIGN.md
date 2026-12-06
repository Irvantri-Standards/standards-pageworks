# DESIGN.md — Standards Pageworks Design System

## 1. Single Authoritative Source (`REC-A04-031`)

**Standards Pageworks** is in 100% equilibrium with **`haryirfantri/irvantri-standards` (Standards Design)** as the single authoritative source of truth. Canonical CSS custom properties (`--is-*`) are vendored read-only from `AST-D01-02_Design-Tokens.css` into `src/styles/irvantri-tokens.css` and imported by `src/index.css`.

| Domain | Authoritative Standard (`irvantri-standards`) | Local Implementation |
| :--- | :--- | :--- |
| **Brand Attribution & App UI Lockup** | `A03 (v1.3.0) §5.1.5`–`§5.1.6`, `REC-A03-001` (`Symbol + Pageworks` in compact chrome; full `Irvantri Standards` in hero & exports) | `WorkspaceLaunchpadHeader.tsx`, `DocumentEditor.tsx`, `PresentationEditor.tsx` |
| **Color Palettes & Themes** | `B02 (v2.2.0)` (Light, Dark `§5.7`, Irvantri `§5.8`), `D01 (v1.3.0) §5.2.3`, `AST-D01-01`/`02` | `src/styles/irvantri-tokens.css`, `src/index.css`, `src/utils/theme.ts` |
| **Typography Scale** | `B03 (v3.0.0) §5.2.2` & `§5.2.6` (Workspace UI scale); `E01`/`E04` (normative print/slide overrides inside `.a4-sheet` & `.slide-sheet`) | `index.html`, `src/index.css` |
| **Control Heights & Elevation** | `B04 (v1.3.0) §5.1.4` & `§5.2.3`, `D03 (v2.2.0) §5.1.2` (`30/36/44 px` desktop tiers, `44 px` mobile floor; 3-tier `--is-shadow-card`/`popover`/`dialog`) | `src/index.css`, `src/components/` |
| **Focus Rings & Accessibility** | `D04 (v2.0.0) §5.2.4` (mandatory `2 px` solid outline, `1–2 px` offset, `100%` button coverage) | `src/index.css`, all `src/components/*.tsx` |
| **Subtle Custom Scrollbars** | `D03 (v2.2.0) §5.7.1`, `AST-D03-01` (`8 px` track, `4 px` `rounded-sm` thumb, `scrollbar-gutter: stable`) | `src/index.css` |
| **Document & Slide Outputs** | `E01`–`E05`, `D05`, `PUB-03` | `A4PreviewPane.tsx` / `A4SheetContent.tsx` / `A4MarkdownRenderer.tsx`, `SlideSheetBody.tsx`, `src/utils/preflight.ts`, `src/utils/exportFiles.ts` |

Do **not** edit `src/styles/irvantri-tokens.css` manually. Update `irvantri-standards` first, rebuild `AST-D01-02_Design-Tokens.css`, and re-vendor.

## 2. Pageworks-Specific Theme & Token Mapping

- **4 Theme Modes (`src/utils/theme.ts`):** `light` (default), `irvantri` (`html[data-theme="irvantri"]`), `dark` (`.dark`), and `system` (`prefers-color-scheme: dark`).
- **Always-Light Document Sheets:** `.a4-sheet` (`595px × 842px`) and `.slide-sheet` (`960px × 540px`) explicitly use `--color-light-*` tokens and normative `E01`/`E04` font-size overrides in `src/index.css` so live previews remain print-faithful even in Dark Mode.
- **Elevation Aliasing:** `--shadow-card`, `--shadow-popover`, and `--shadow-dialog` in `src/index.css` alias directly to `--is-shadow-card`, `--is-shadow-popover`, and `--is-shadow-dialog`.
- **Monospace Boundary:** Document outputs (`.a4-sheet`, `.pw-doc-*`, `.slide-sheet`) and the editable prose editor (`#section-textarea`, `#editor-line-numbers`) follow their normative/editor monospace rules. Across application UI chrome, `font-code` is reserved strictly for codes & identifiers (document/deck codes, versions, waiver IDs, asset filenames), syntax/rule IDs/code (`{#id}`, `E01 §5.2`, page-range syntax), and `<kbd>` shortcuts. UI counters, ratios, zoom percentages, file/word counts, format pills, and timestamps use the proportional UI font with `tabular-nums`.

## 3. Icon Convention

- **Mandatory Icon Set:** Every UI icon must be **Heroicons v2.0** (24×24 outline, `viewBox="0 0 24 24"`, `strokeWidth="1.5"`, `strokeLinecap="round"`, `strokeLinejoin="round"`), except the custom `IrvantriLogo` emblem.
- **Single Source of Truth:** All UI icons live exclusively in `src/components/Icons.tsx` with `aria-hidden="true"`. Never inline ad-hoc `<svg>` tags in other components or import third-party icon libraries.

## 4. Layout Shells, Chrome Parity & Required UI States

- **Viewport Frame:** Full-viewport non-scrolling shell (`h-screen overflow-hidden flex flex-col`) with internal scrollable panes (`scrollbar-gutter: stable`).
- **Launchpad & Workspace (`WorkspaceHome.tsx`):** Full-width scroll-driven morphing `Launchpad` (`WorkspaceLaunchpadHeader.tsx` + `WorkspaceLaunchpadArt.tsx`, collapsing into a centered 3-column `56px` sticky `Topbar`) + `Workspace` area divided into `Folios` and `Figures` tabs (`WorkspaceAssetsView.tsx`) with card-integrated explorer toolbar (inline stats left; centered `Format`, `Status`, `Sort` dropdowns right with folio counts and color-coded status count badges) + `WorkspaceLibraryTable.tsx` (`table-fixed`, narrow `Identifier` column uses `truncate` + `title` tooltip) + right `Preview panel` (`WorkspacePreviewRail.tsx`) toggled via row click or right-edge button (row `⋮` menus never shift/open the `Preview panel`).
- **Document & Deck Editors (`DocumentEditor.tsx`, `PresentationEditor.tsx`):** `.pw-print-shell` sidebar-first 3-pane workbench with no desktop top bar: left `WorkbenchSidebar.tsx` (`Pageworks` lockup, theme toggle, `⌘K` search bar, and vertical rail switching `Folios` switcher/`Create folio`, `Outline panel` in `DocumentOutlineRail.tsx` / `Slides panel` in `PresentationOutlineRail.tsx`, and `Figures panel` in `DocumentAssetsPanel.tsx`, plus a `56 px` collapsed rail), center `Canvas`, right `WorkbenchRightSidebar.tsx` (pin toggle on the inner-left header edge mirroring the left sidebar—not on the collapsed rail—folio identifier + `StatusBadge`, and outer-right rail with `Preview` on the top row, `Preflight`, and `Export` switching standard titled panels: `Preview panel` in `A4PreviewPane.tsx` / 16:9 `slide-sheet` with `Single`/`Scroll`/`Grid` modes, `WorkbenchPreflightPanel.tsx`, and `Export panel` in `DocumentExportPanel.tsx` / `PresentationExportPanel.tsx`), compact `< 1024 px` `EditorCompactHeader` (`EditorSidebarChrome.tsx`) for drawer viewports, and `#print-export-root` as a direct child of `.pw-print-shell`.
- **Editor Sidebar Parity:** Left and right sidebars share a `48 px` header row (`Pageworks` + theme/pin controls left; pin toggle on the inner-left edge + identifier/`StatusBadge` right), `56 px` collapsed icon rails (brand/search icon top-left; `Preview` icon top-right), and mirrored panel headers across `Outline`/`Slides`/`Figures` and `Preview`/`Preflight`/`Export`.
- **Dropdowns & Popovers:** `4px` gap (`mt-1`/`mb-1`), `rounded-md`, `p-1.5` with `gap-0.5`, `border-border-subtle`, `--shadow-popover`, symmetrically centered against triggers with `8px` viewport-edge clamping; Workspace `Format`/`Status`/`Sort` lists omit checkmarks.
- **Naming & Casing ([GLOSSARY.md](GLOSSARY.md)):** `Export workspace as JSON` for full-workspace export and `Export folio as JSON` (`Export document as JSON` / `Export deck as JSON`) for single or selected exports. All UI labels, tabs, panel headings (`Outline panel`, `Slides panel`, `Figures panel`, `Preview panel`, `Export panel`), dialog titles (`Export document`, `Export deck`, `Delete document`, `Delete deck`), table column headers, buttons, tooltips, placeholders, `aria-label`s, and notifications use strict `C03 §5.1.2` **sentence case** (proper nouns/unit names such as `Table of Contents`, `Distribution List`, `Revision History`, `Back Page`, `Command Palette`, and named slide layouts, registered Offerings, `C02 §5.4.1` statuses, and `C02 §5.2.2` acronyms retain Title Case/uppercase). Physical output specs (`A4`, `3 mm bleed`, `.pageworks.json`) stay in helper/info copy, never interactive control labels.
- **Required States:** Empty workspace, search/filter no-results with `Reset filters`, preflight warning/ready banners with `Fix` buttons, `Blocked` / `Invalid range` / `Locked` export buttons, and `role="alert"` error notices.

## 5. Finalized UI Areas (Do Not Alter Without Explicit Authorization)

- **4-Mode Theme Toggle:** `ThemeIcon` mapping (`light` Sun, `irvantri` Swatch, `dark` Moon, `system` Monitor) and cycle order (`light → irvantri → dark → system`).
- **Shared Primitives:** `ConfirmDialog.tsx`, `CustomSelect.tsx`, and `StatusBadge.tsx`.
- **Formal Document Page Frame (`A4PageFrame.tsx`, `.pw-doc-*` in `src/index.css`):** TPL-E01-06 master parity (authorized by the Owner, 2026-12-03): Parent-Endorsed Lockup (`ParentLockup` in `Icons.tsx`, `AST-B01-03`) at `80 mm` on the cover and `72 mm` in the running header and on the back page; `4 mm` Deep Navy / Signal Red cover spine; `2 mm` `24% / 76%` body-page edge strip; E02 status badge and verbatim banner; `title | version` footer with `Page X of Y`; light paper colour tier in every UI theme.
- **A4 & 16:9 `@media print` Sheet Geometry (`src/index.css`):** `.a4-sheet`, `.slide-sheet`, `.pw-print-shell > :not(#print-export-root)` print isolation, `#print-export-root .pw-print-page` breaking (`:last-child { break-after: auto; }`), `.pw-print-a4` (`210mm × 297mm`, no padding: the `A4PageFrame` carries the TPL-E01-06 margins of `40 / 20 / 32 / 20 mm` on body pages and `16 / 20 / 0 / 24 mm` on the cover), `html.pw-print-doc-press .pw-print-a4` (`230mm × 317mm`, A4 trim inset `10mm`, `3mm` cover spine and edge-strip bleed, `3mm`-offset corner crop marks, no dashed trim outline), and `.pw-print-slide` (`960px × 540px`).
