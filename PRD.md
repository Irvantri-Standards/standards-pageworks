# PRD.md — Standards Pageworks

## 1. Product Overview

**Standards Pageworks** is an offline-first browser authoring workspace for creating, verifying, and exporting controlled **A4 Formal Documents** (`Formal Document`) and **16:9 Presentations** (`16:9 Presentation`) with live normative preflight verification.

All library items, drafts, theme preferences, and panel settings persist locally in browser `localStorage`, with portable `.pageworks.json` backups, Markdown (`.md`) exports, scoped browser print-to-PDF output, and client-side ISO 32000-1 PDF finishing via `pdf-lib`.

---

## 2. Core Implemented User Flows

### 2.1 Workspace Library (`src/components/WorkspaceHome.tsx`, `src/components/WorkspacePreviewRail.tsx`)
- **Centered Studio Launchpad**: Brand mark, tagline, full-text library search (`Ctrl/Cmd+K`), `New Document` creation flow (`Formal Document` or `16:9 Presentation`), and file import trigger.
- **Top-Right Utilities**: 4-mode theme switcher (`light` → `irvantri` → `dark` → `system`) and library `Backup JSON` export.
- **Explorer Table & Multi-Selection**:
  - Filter by mode (`Formal Document`, `16:9 Presentation`), document status (`Planned`, `Draft`, `In Review`, `Approved`, `Sync Required`, `Deprecated`), and full-text query across titles, codes, sections, and slides.
  - Sort by `Recently updated`, `Title A–Z`, or `Code A–Z`.
  - Desktop file-explorer selection via click, `Shift+Click` range, `Ctrl/Cmd+Click` toggle, `Ctrl/Cmd+A` select all, `Escape` clear, keyboard roving focus (`ArrowUp`/`ArrowDown`/`Home`/`End`), and pointer marquee drag (`src/utils/workspaceSelection.ts`).
  - Right-click context menu and right-side `WorkspacePreviewRail` for single or multi-item inspection, duplication, JSON export, and confirmed deletion (`ConfirmDialog`).
  - Hash URL routing (`#doc/<id>`, `#deck/<id>`) for bookmarkable deep links and browser Back/Forward history (`src/utils/urlRoute.ts`).
- **File Import**: Import `.pageworks.json` / `.json` (workspace bundle, single wrapped `WorkspaceItem`, raw `FormalDocumentDraft`, or raw `PresentationDraft`), `.md`, `.txt`, and `.html` files into the local library (`parseImportedFiles`).

### 2.2 Formal Document Editor (`src/components/DocumentEditor.tsx`, `DocumentOutlineRail.tsx`, `DocumentSectionPanels.tsx`, `A4PreviewPane.tsx`)
- **Structured Document Anatomy**:
  - **Front matter**: `Cover` metadata form (`cov-title`, `cov-subtitle`, `cov-id`, `cov-version`, `cov-status`, `cov-category`, `cov-date`, `cov-next-review`, `cov-owner`, `cov-approver`, `cov-classification`, `cov-waiver`, `cov-waiver-id`, `cov-waiver-expiry`), `Distribution list` (with `distIncludePdf` toggle), `Contents` (`contentsSettings`: TOC, TOC depth, TOF, LOT), and optional `Opening` prose section.
  - **Chapters**: Numbered Markdown prose sections with slash-insert snippets (`/`) for tables, callouts (`[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`, `[!SUMMARY]`), figures, cross-references, footnotes, and `signoff` blocks.
  - **Back matter**: Appendices, `Revision history` (with `revIncludePdf` toggle), and `Back page` (`backpageSettings`: `includeInPdf`, notice, colophon).
- **Command Palette (`Cmd/Ctrl+K`)**: `CommandPaletteDialog.tsx` for jumping across sections, switching library items, and triggering authoring actions with MRU persistence (`pageworks-palette-mru-v1`).
- **Live A4 Preview (`A4PreviewPane.tsx`)**: Real-time A4 sheet preview supporting `single`, `scroll`, and 2-up `spread` modes plus zoom controls, respecting `Include in PDF` flags.
- **Live Normative Preflight (`src/utils/preflight.ts`)**: Continuous validation across cover metadata, cover/body overflow measurement, distribution/revision rows, and chapter Markdown, with inline quick-fixes (`insert-table-source`, `demote-h1`, `sanitize-svg`) and field jump focus.

### 2.3 16:9 Presentation Editor (`src/components/PresentationEditor.tsx`)
- **Slide Deck Authoring**: Slide outline rail, metadata bar (`code`, `title`, `status`, `owner`, `version`, `date`), slide reordering/duplication/deletion, body editor, speaker notes, and footer note.
- **7 Supported Slide Layouts (`SlideLayoutKind`)**:
  1. `Title Cover`
  2. `Executive Summary`
  3. `Two-Column Split`
  4. `Metric Grid`
  5. `Comparison Table`
  6. `Process Timeline`
  7. `Closing Sign-off`
- **Live 16:9 Preview & Preflight**: Normative `960px × 540px` preview canvas (`SlideSheetFrame.tsx`) with vector Parent-Endorsed Lockup (`AST-B01-03`), closing-slide copyright (`A03 §5.6.1`), and live measured E04 overflow + line-count preflight checks per slide.

### 2.4 Export & PDF Finishing (`src/components/DocumentExportPanel.tsx`, `src/components/PresentationExportPanel.tsx`, `src/utils/exportFiles.ts`, `src/utils/pdfFinish.ts`)
- **Scoped Digital PDF (`A4 portrait`)**: Export `all` sections, a single `section`, or specific `pages` (e.g., `6` or `1, 2–4`) with original page numbers preserved and `Include in PDF` flags honored (`getPrintableSections`). Blocked whenever any preflight check fails in the selected scope or the page range is invalid.
- **Commercial Press PDF (`230mm × 317mm`, 3 mm bleed + offset crop marks)**: Trim-marked A4 press layout with on-screen **Press Preview** (`E01 §5.5.7`), unlocked **only** when `cov-status === 'Approved'`, no raster figures are present, and all scoped preflight checks pass.
- **16:9 Presentation PDF (`960px × 540px`)**: One-click scoped print (`triggerScopedPrint('deck')`) gated by E04 slide preflight & measured overflow verification.
- **Step 2 · Finish Saved PDF (`pdf-lib`)**: Client-side post-processor (`finishPdfBytes`) that takes a browser-saved PDF and injects ISO 32000-1 metadata (`Title` with `showInWindowTitleBar: true`, `Author`, `Subject`, `Creator`, `Producer`, `Keywords`), catalog language (`/Lang`), clickable top-level `/Outlines` bookmarks (`PageMode: UseOutlines`), and PDF `TrimBox`/`BleedBox` on `230 × 317 mm` press sheets.
- **Portable Local Copies**: Cross-browser safe downloads (`downloadJsonFile`, `downloadTextFile`) for `.pageworks.json` source copies and `.md` Markdown exports.

---

## 3. Normative Preflight Business Rules (`src/utils/preflight.ts`)

| Standard | Scope | Enforced Rules |
| --- | --- | --- |
| **E01** (§5.1.3, §5.1.4, §5.2, §5.5.5) | Formal Document | Required cover fields (`title`, `code`, `category`, `classification`, `owner`, `approver`), waiver ID (`REC-A04-NNN`) and expiry when waiver is enabled, cover title/metadata overflow blocking, body overflow blocking, at least one non-empty prose chapter, complete distribution rows (when `distIncludePdf`), complete revision rows (when `revIncludePdf`), and top revision matching cover version. |
| **E02** (§5.1) | Formal Document | Semantic version format `vMAJOR.MINOR.ERRATA` excluding `v0.0.0`. |
| **C02** (§5.4.1) | Formal Document | Status must be one of the 6 controlled `DocumentStatus` values; `Approved` status requires `v1.0.0+` (disallows `v0.x.y`). |
| **C04** (§5.2) | Formal Document | Valid ISO 8601 `YYYY-MM-DD` issue date and next-review date; next-review date cannot precede issue date; revision row dates must follow ISO 8601. |
| **E05** (§5.2.2, §5.5, §5.6.2, §5.6.3, §5.6.4, §5.7.1, §5.7.2, §5.8) | Formal Document | No `# H1` inside chapters/appendices (`demote-h1` quick-fix); `[!SUMMARY]` only in `Opening`; captioned tables require `Source:` underneath (`insert-table-source` quick-fix) and non-empty cells; local images only (no `http(s)://`) with alt text; SVG sanitization & palette check (`sanitize-svg` quick-fix); valid footnote definitions `[^id]:`; valid & unique `{#id}` cross-references; `signoff` blocks must include both `Name` and `Role`. |
| **E04** (§5.2.1, §5.2.3, §5.2.4) | 16:9 Presentation | Every slide must have a headline, at most 12 non-empty content lines, fit within the measured `960 × 540 px` frame without overflow, and carry a footer or deck owner attribution. |

---

## 4. Out of Scope (Current Offline-First Client Architecture)

The following capabilities are intentionally excluded from the current client-only architecture and must not be introduced without a separate architectural milestone:
- Backend web server, REST API routes, or hosted database synchronization.
- User authentication, user accounts, or role-based access control.
- Real-time multi-user collaborative editing or WebSocket sync.
- Server-side or client-side Gemini / LLM API calls, chatbots, or AI assistants.
