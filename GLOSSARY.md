# GLOSSARY.md — Standards Pageworks Nomenclature

Authoritative product UI nomenclature for **Standards Pageworks** ([ADR 0022](docs/adr/0022-nomenclature-standardization.md)).

---

## 1. Governance Scope & Casing

- **Scope split:** `GLOSSARY.md` governs **Standards Pageworks** product UI terminology (surfaces, navigation chrome, form labels, action controls, preflight messages, and editor copy). **Standards Design** (`Irvantri-Standards/standards-design`: `C02`, `C03`, `E01`–`E05`) governs cross-organization standards, brand marks, controlled statuses, and normative A4/16:9 output rules.
- **Sentence case (`C03 §5.1.2`):** All UI labels, tabs, panel headings, dialog titles, table column headers, buttons, tooltips, placeholders, `aria-label` attributes, and notifications SHALL use **sentence case**. Title Case applies ONLY to:
  - Proper nouns, proper unit names (`Distribution List`, `Table of Contents`, `List of Figures`, `List of Tables`, `Revision History`, `Back Page`, named slide layouts, `Command Palette`, `Bottom Bar`), and registered Offerings: `Standards Pageworks`, `Pageworks`, `Irvantri Standards`, `Irvantri` (theme name).
  - Controlled `C02 §5.4.1` statuses: `Planned`, `Draft`, `In Review`, `Approved`, `Sync Required`, `Deprecated`.
  - Exempt uppercase initialisms/acronyms (`C02 §5.2.2`): `PDF`, `JSON`, `SVG`, `PNG`, `JPEG`, `HTML`, `CSS`, `CSV`, `URL`, `ASCII`, `A4`, `E01`–`E05`, `C02`, `ISO`.
- **Control label boundary:** Physical output specs (`A4`, `3 mm bleed`, `.pageworks.json`) SHALL NOT appear in interactive control labels; place them in helper or info copy only.

---

## 2. Homepage Surfaces

| Surface | Definition | Retired Variants |
| --- | --- | --- |
| **`Launchpad`** | Top hero/header portion of the homepage before scrolling (brand mark, product name, search bar, primary create/import/export actions; morphs into the sticky topbar on scroll). | `Studio Launchpad`, `Standards Pageworks Studio Launchpad` |
| **`Workspace`** | Browsing area below `Launchpad` where users browse and manage folios and figures, divided into two tabs: **`Folios`** and **`Figures`**. | `Home`, `Workspace Home`, `Library`, `Workspace Library`, `Local Workspace Library`, `local library`, `local browser library`, `browser library`, `Assets`, `Workspace Assets Manager` |

---

## 3. Content Taxonomy (2×2 Model)

| Umbrella Term | Meaning | Types / Formats (UI Labels) | Retired Variants |
| --- | --- | --- | --- |
| **`Folio`** | Any authored work in Pageworks. | **`Document`** (A4 format) · **`Deck`** (16:9 slide format) | Umbrella `Document(s)`, `item(s)`, `workspace items`, `library file`, `draft`; UI format labels `Formal Document`, `A4 formal documents`, `A4 standards documents`, `A4 Guide`, `16:9 Presentation`, `16:9 executive decks`, `16:9 Deck` |
| **`Figure`** | Any uploaded file attachable to a folio. | **`Image`** (raster: PNG, JPEG) · **`Vector`** (SVG) | `asset(s)`, `workspace assets`, `file(s)`, `uploaded files`, `diagram` (as a top-level file kind) |

> **Backward compatibility:** Stored `.pageworks.json` and `localStorage` `mode` values (`'Formal Document'`, `'16:9 Presentation'`), property names (`docId`, `assets`, `presentation`, `distributionRows`, `contentsSettings`), serialized `SlideLayoutKind` values (`'Title Cover'`, `'Closing Sign-off'`, etc.), `localStorage` keys (`pageworks-*`), and URL hash routes (`#doc/<id>`, `#deck/<id>`) remain unchanged internally.

---

## 4. Interface Layout Chrome

| Term | Definition & Usage | Retired Variants |
| --- | --- | --- |
| **`Topbar`** | Top application header bar; divided by toggles or dropdowns into **`Tab`** controls. | — |
| **`Sidebar`** | Left or right dockable side region; divided by toggles or dropdowns into **`Panel`** views (`Outline panel`, `Slides panel`, `Figures panel`, `Preview panel`, `Export panel`). | `rail`, `inspector` (in UI copy and `aria-label`s) |
| **`Bottom Bar`** | Bottom bar region (when present); divided into **`Tab`** controls. | — |
| **`Canvas`** | Main center authoring/editing area where work is performed. | — |
| **`Command Palette`** | Keyboard-invoked (`⌘K` / `Ctrl K`, OS-aware) search and action list in the left `Sidebar` of an editor. It opens in place, not as a modal. In the `Workspace` the shortcut moves focus to the folio search. Theme-switching copy includes `System`. | `Slide command palette`, bare `palette`, hardcoded `(Ctrl+K)` |
| **`Fit`** / **`Grid`** | Preview zoom/layout controls (`Fit` = fit width; `Grid` = multi-page 2-up grid layout). | `Fit width`, `Fit to width`, `Fit to panel width`, `2-up`, `2-up spread`, `2-up Spread (50%)`, `Scroll all` |

---

## 5. Document Anatomy (Umbrella: `Section`)

| Group | Canonical Sections, Subparts & Blocks | Retired Variants |
| --- | --- | --- |
| **Front sections** | **`Cover`**: `Title`, `Subtitle`, `Identifier`, `Version`, `Status`, `Category`, `Issue date`, `Next review`, `Owner`, `Approver`, `Classification`, `Waiver` (`Waiver identifier`, `Waiver expiry date`)<br>**`Distribution List`**: `Include in PDF` toggle; columns `Name`, `Role`, `Organization`; `Add recipient`, `Remove recipient`<br>**`Table of Contents`**: `Table of Contents` toggle + depth (`Chapters only`, `Chapters & subsections`, `Full depth`), `List of Figures`, `List of Tables` *(applies to editor UI, new/imported drafts, load-time normalization of legacy section labels, A4 PDF heading, and `E05 §5.8.1`–`§5.8.2`)*<br>**`Opening`**: prose canvas (only section accepting `Summary` callout) | `Front matter`, `Front`, `Cover and metadata`, `Document title`, `Code`, `Document Code`, `Waiver ID`, `Contents`, `Auto-generated lists & contents` |
| **Chapters** | Numbered prose **`Chapters`**; insertable `/` blocks: unified **`Figure`** (`Image` / `Vector`, including the optional SVG normative preset inside the unified figure picker), `Table`, `Landscape table`, `Callout` (`Note`, `Tip`, `Important`, `Warning`, `Caution`, `Summary`), `Clause`, `Sign-off`, `Cross-reference`, `Footnote`, `Code block`, `Quote` | Separate top-level `Diagram (SVG, normative preset)` `/` menu item |
| **Back sections** | **`Appendix`** / **`Appendices`** *(lettered `Appendix A`, `Appendix B`, …)*<br>**`References`** *(plural)*<br>**`Revision History`**: `Include in PDF` toggle; columns `Version`, `Date`, `Type`, `Summary of changes`, `Approver`; `Add revision`, `Remove revision`<br>**`Back Page`**: `Include in PDF` toggle, `Notice`, `Include colophon` toggle | `Back matter`, `Back`, `Appendices & back`, `Appendices and references`, `Revision log`, bare `Summary` (as revision column), `Back page & colophon`, `back cover` |

---

## 6. Deck Anatomy (Umbrella: `Slide`)

| Element | Canonical Terms | Retired Variants |
| --- | --- | --- |
| **Slide groups** | **`Opening`**, **`Boards`**, **`Closing`** | — |
| **Deck settings** | `Title`, `Identifier`, `Status`, `Owner`, `Version`, `Issue date` | `Deck Settings`, `Deck title`, `Code`, `Date` |
| **Per-slide fields** | **`Headline`** *(slide title)*, `Layout`, `Footer attribution`, `Body`, `Speaker notes` | `Slide headline`, `Presenter notes`, `footer owner attribution` |
| **Slide layout UI labels** | `Opening` *(stored `Title Cover`)*, `Executive Summary`, `Two-Column Split`, `Metric Grid`, `Comparison Table`, `Process Timeline`, `Closing Sign-off` | `Title Cover` (replaced by `Opening` in visible UI and `.slide-sheet`) |

> **`.slide-sheet` alignment:** Rendered 16:9 slides (`SlideSheetFrame` / `SlideSheetBody`) display `Identifier`, `Issue date:`, `Untitled slide`, and the proper layout names above while keeping stored `SlideLayoutKind` values intact.

---

## 7. Metadata, Fallbacks & Preflight

| Category | Canonical Terms | Retired Variants |
| --- | --- | --- |
| **Metadata fields** | **`Identifier`**, **`Issue date`**, **`Updated`**, **`Summary of changes`** | `Code`, `Document Code`, `Effective Date`, bare `Date`, `Modified`, bare `Summary` |
| **Untitled fallbacks** | **`Untitled document`**, **`Untitled deck`**, **`Untitled slide`** | bare `Untitled`, `Untitled Formal Document`, `Untitled 16:9 Presentation`, `Untitled Slide` |
| **Empty owner** | `Unassigned` (Workspace and preview summaries) · `—` (formal A4 and slide sheet output) | — |
| **Preflight** | Feature name **`Preflight`**; individual rule item **`check` / `checks`** (`2 checks remaining`, `All checks pass`, `Checks in this section`, `Checks on this slide`) | `open checks`, `preflight checks remaining` |

---

## 8. Action Verb Templates

Bracketed words `[...]` MAY be omitted when context is unambiguous; `/` denotes choosing a single variant (use dropdowns, toggles, or menus when multiple choices exist).

- **Export / Import:**
  - `Export [workspace] as JSON/Markdown` *(retires `Backup JSON`)*
  - `Export [folio/document/deck] as JSON/Markdown` *(retires `Export JSON (.pageworks.json)`)*
  - `Import [workspace] from JSON/Markdown`
  - `Import [folio/document/deck] from JSON/Markdown`
- **PDF Printing & Finishing:**
  - `Print [folio/document/deck] to [digital/press] PDF`
  - `Finish [folio/document/deck] to [digital/press] PDF`
  - `Choose saved PDF` · `Press preview`
- **Destructive vs. Non-Destructive Removal:**
  - `Delete` — permanent removal of a folio, section, slide, or figure; confirmation dialog names the exact type (`Delete document`, `Delete deck`, `Delete 3 folios`, `Delete 2 figures`).
  - `Remove` — removing a table row or item from selection (`Remove recipient`, `Remove revision`, `Remove from selection`).
- **Common Navigation & Figure Actions:**
  - `Open in editor`, `Duplicate`, `Copy Markdown`, `Inspect`, `Rename`, `Replace figure`, `Download figure`, `Clean unused`, `Reset filters`.

---

## 9. Retired-Terms Quick Reference

| Retired UI Term | Canonical Replacement |
| --- | --- |
| `Studio Launchpad` | `Launchpad` |
| `Home`, `Workspace Home`, `Library`, `Workspace Library`, `Assets`, `Workspace Assets Manager` | `Workspace` (`Folios` \| `Figures`) |
| Umbrella `Document(s)`, `item(s)`, `workspace items`, `library file`, `draft` | `Folio` / `folios` |
| `Formal Document`, `A4 Guide`, `16:9 Presentation`, `16:9 Deck` (in UI labels) | `Document` · `Deck` |
| `asset(s)`, `file(s)`, `uploaded files`, `diagram` (top-level kind) | `Figure` (`Image` \| `Vector`) |
| `rail`, `inspector` | `Sidebar` / `Panel` (`Outline panel`, `Slides panel`, `Figures panel`, `Preview panel`, `Export panel`) |
| `Front matter`, `Back matter`, `Appendices & back`, `Back` | `Front sections`, `Back sections`, `Appendices` |
| `Contents`, `Auto-generated lists & contents` | `Table of Contents` |
| `Code`, `Document Code`, `Waiver ID`, `Effective Date`, `Date`, `Modified` | `Identifier`, `Waiver identifier`, `Issue date`, `Updated` |
| `Presenter notes`, `Slide headline` | `Speaker notes`, `Headline` |
| `Backup JSON`, `Export JSON (.pageworks.json)` | `Export [workspace] as JSON`, `Export [folio/document/deck] as JSON` |
| `Fit width`, `Fit to width`, `2-up`, `2-up spread`, `Scroll all` | `Fit`, `Grid` |
| `Untitled`, `Untitled Formal Document`, `Untitled 16:9 Presentation`, `Untitled Slide` | `Untitled document`, `Untitled deck`, `Untitled slide` |
