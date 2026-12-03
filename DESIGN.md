# DESIGN.md — Standards Pageworks Design System

All visual tokens and print geometry are defined in `src/index.css` (Tailwind CSS v4 `@theme`) and Google Fonts loaded in `index.html`.

---

## 1. Color Tokens (`@theme` in `src/index.css`)

### Brand, Structural & Status Accents

| Token | Hex | Usage |
| --- | --- | --- |
| `--color-brand-accent` | `#DE0029` | Signal Red brand hairline, emblem accent, print header mark |
| `--color-border-default` | `#5F6C7E` | Interactive borders, input outlines, dialog frames |
| `--color-border-subtle` | `#E2E8F0` | Card dividers, table hairlines, section separators |
| `--color-text-muted` | `#5F6C7E` | Secondary descriptions, metadata captions |
| `--color-status-informative` | `#074C96` | Informative badge ink / indicator |
| `--color-status-success` | `#166534` | Approved / preflight-ready ink & icon |
| `--color-status-warning` | `#92400E` | Preflight warning / In Review ink & icon |
| `--color-status-danger` | `#A42332` | Validation error / destructive action |
| `--color-status-neutral` | `#424751` | Draft / Deprecated neutral status ink |

### Light Theme Surfaces & Semantics

| Token | Hex | Pair / Foreground Token | Hex |
| --- | --- | --- | --- |
| `--color-light-primary` | `#074C96` | `--color-light-on-primary` | `#FFFFFF` |
| `--color-light-primary-hover` | `#102F60` | `--color-light-on-primary-hover` | `#FFFFFF` |
| `--color-light-deep` | `#092B55` | `--color-light-on-deep` | `#FFFFFF` |
| `--color-light-canvas` | `#F8FAFC` | `--color-light-on-canvas` | `#0F172A` |
| `--color-light-surface` | `#FFFFFF` | `--color-light-on-surface` | `#0F172A` |
| `--color-light-surface-muted` | `#F1F5F9` | `--color-light-on-surface-muted` | `#424751` |
| `--color-light-surface-tint` | `#EFF6FF` | `--color-light-on-surface-tint` | `#074C96` |
| `--color-light-danger` | `#A42332` | `--color-light-on-danger` | `#FFFFFF` |
| `--color-light-danger-bg` | `#FFEDEA` | `--color-light-on-danger-bg` | `#93000A` |
| `--color-light-success-bg` | `#ECFDF3` | `--color-light-on-success-bg` | `#166534` |
| `--color-light-warning-bg` | `#FFFBEB` | `--color-light-on-warning-bg` | `#92400E` |
| `--color-light-informative-bg` | `#EFF6FF` | `--color-light-on-informative-bg` | `#102F60` |
| `--color-light-neutral-bg` | `#F1F5F9` | `--color-light-on-neutral-bg` | `#424751` |

### Dark Theme Surfaces & Semantics (`.dark`)

| Token | Hex | Pair / Foreground Token | Hex |
| --- | --- | --- | --- |
| `--color-dark-primary` | `#66B2FF` | `--color-dark-on-primary` | `#092B55` |
| `--color-dark-primary-hover` | `#AAC7FF` | `--color-dark-on-primary-hover` | `#092B55` |
| `--color-dark-deep` | `#DCE3F0` | `--color-dark-on-deep` | `#0B1120` |
| `--color-dark-canvas` | `#0B1120` | `--color-dark-on-canvas` | `#DCE3F0` |
| `--color-dark-surface` | `#111C2E` | `--color-dark-on-surface` | `#DCE3F0` |
| `--color-dark-surface-muted` | `#1E293B` | `--color-dark-on-surface-muted` | `#A7B2C6` |
| `--color-dark-surface-tint` | `#163058` | `--color-dark-on-surface-tint` | `#D6E3FF` |
| `--color-dark-danger` | `#FF8A96` | `--color-dark-on-danger` | `#410002` |
| `--color-dark-danger-bg` | `#4A181C` | `--color-dark-on-danger-bg` | `#FFDAD6` |
| `--color-dark-success-bg` | `#133224` | `--color-dark-on-success-bg` | `#6EE7A8` |
| `--color-dark-warning-bg` | `#36260E` | `--color-dark-on-warning-bg` | `#FCD34D` |
| `--color-dark-informative-bg` | `#163058` | `--color-dark-on-informative-bg` | `#D6E3FF` |
| `--color-dark-neutral-bg` | `#1E293B` | `--color-dark-on-neutral-bg` | `#DCE3F0` |

---

## 2. Typography Scale

Loaded from Google Fonts in `index.html`:
- `--font-headline`: `"Noto Sans Display", sans-serif` (weights `700`, `800`)
- `--font-body` & `--font-label`: `"Noto Sans", sans-serif` (weights `400`, `500`, `600`, `700`)
- `--font-code`: `"Noto Sans Mono", monospace` (weights `400`, `500`, `600`)

### UI Chrome Utilities vs. Normative Sheet Overrides

| Utility Class | UI Chrome Scale | Inside `.a4-sheet` / `.slide-sheet` |
| --- | --- | --- |
| `text-headline-lg` | `22px / 28px`, `-0.44px`, `700` | `32px / 38px`, `-0.64px`, `800` |
| `text-headline-lg-mobile` | `20px / 26px`, `-0.36px`, `700` | — |
| `text-headline-kpi` | `22px / 28px`, `-0.44px`, `700` | — |
| `text-headline-md` | `16px / 22px`, `-0.24px`, `700` | `20px / 26px`, `-0.3px`, `700` |
| `text-headline-sm` | `14px / 20px`, `-0.14px`, `700` | `16px / 22px`, `-0.16px`, `700` |
| `text-body-lg` | `14px / 21px`, `400` | `16px / 24px` |
| `text-body-md` | `13px / 19px`, `400` | `14px / 21px` |
| `text-label-lg` | `13px / 18px`, `600` | `14px / 20px` |
| `text-label-sm` | `11px / 15px`, `0.65px`, `600` | `12px / 16px`, `1.2px` |
| `text-code-md` | `12px / 16px`, `500` | `14px / 20px` |

---

## 3. Theme Modes, Spacing, Radii & Motion

### 4 Theme Modes (`src/utils/theme.ts`)
1. **`light`**: Default crisp slate canvas (`#F8FAFC`) and white surfaces (`#FFFFFF`).
2. **`irvantri`**: Activated via `html[data-theme="irvantri"]`. Applies soft tonal Brand Blue chrome bars (`#DCE6FA` with `#C2D0EC` borders and `#092B55` ink), reveals `.irvantri-accent-bar` (`#DE0029` hairline), and accents cards via `.irvantri-card-blue` (`#074C96`) and `.irvantri-card-red` (`#DE0029`).
3. **`dark`**: Activated via `.dark` class on `<html>` (`@custom-variant dark (&:where(.dark, .dark *));`).
4. **`system`**: Follows `(prefers-color-scheme: dark)` dynamically.

### Spacing, Radii & Transitions
- **Spacing**: `--spacing-space-1` (`4px`), `-2` (`8px`), `-3` (`12px`), `-4` (`16px`), `-5` (`20px`), `-6` (`24px`), `-8` (`32px`), `-11` (`44px` touch target on mobile, responsive `34px` at `@media (min-width: 768px)`), `-12` (`48px`), `-16` (`64px`).
- **Border Radii**: `--radius-none` (`0px`), `--radius-sm` (`4px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-full` (`9999px`).
- **Motion**: `--transition-duration-state-change: 150ms`, `--transition-duration-surface-enter: 250ms`, `--transition-duration-surface-exit: 150ms` using `cubic-bezier(0.2, 0, 0, 1)` (enter/state) and `cubic-bezier(0.3, 0, 1, 1)` (exit).
- **Reduced Motion**: `@media (prefers-reduced-motion: reduce)` collapses all animations, transitions (`0.01ms !important`), and smooth scrolling.

---

## 4. Icon Convention

- **Mandatory Icon Set**: Every UI icon across the website must be **Heroicons v2.0** (24×24 outline, `viewBox="0 0 24 24"`, `strokeWidth="1.5"`, `strokeLinecap="round"`, `strokeLinejoin="round"`), except the custom `IrvantriLogo` brand emblem.
- **Single Source of Truth**: All UI icons live exclusively as inline SVG components in `src/components/Icons.tsx` (`IrvantriLogo`, `ThemeIcon`, `CheckIcon`, `ChevronDownIcon`, `ChevronLeftIcon`, `ChevronRightIcon`, `SearchIcon`, `CloseIcon`, `PlusIcon`, `TrashIcon`, `DuplicateIcon`, `DocumentIcon`, `PresentationIcon`, `UploadIcon`, `WarningIcon`, `CheckCircleIcon`, `ArrowRightIcon`, `ArrowLeftIcon`, `ArrowUpIcon`, `ArrowDownIcon`, `GripDotsIcon`, `EllipsisVerticalIcon`, `EyeSlashIcon`, `AdjustmentsHorizontalIcon`, `ListBulletIcon`, `TableCellsIcon`, `InformationCircleIcon`, `NumberedListIcon`, `PencilIcon`, `LinkIcon`).
- **Strict Rule**: Do **not** inline ad-hoc `<svg>` tags inside other components and do **not** import `lucide-react` or other icon libraries. Add any new Heroicons v2.0 24×24 outline icon directly to `src/components/Icons.tsx` with `aria-hidden="true"`.

---

## 5. Layout Shells & Required UI States

### Layout Shells
- **Viewport Frame**: Full-viewport non-scrolling shell (`h-screen overflow-hidden flex flex-col` on `body` and `#root`) with internal scrollable panes.
- **Workspace Home (`WorkspaceHome.tsx`)**: Full-width scroll-driven morphing Studio Launchpad (`WorkspaceLaunchpadHeader.tsx` + wide-screen `WorkspaceLaunchpadArt.tsx`, collapsing into a centered 3-column `56px` sticky bar) + card-integrated explorer toolbar (inline item/check counts on the left and Format, Status, and Sort dropdowns on the right, with item counts inside the Format list and color-coded status count badges inside the Status list inside the `overflow-clip` rounded table card with `top-[56px]` sticky `<thead>`) + right `WorkspacePreviewRail` opened via row selection or a dedicated symbol-only right-edge toggle button (row `⋮` action menus never shift or open the preview rail).
- **Document Editor (`DocumentEditor.tsx`)**: `.pw-print-shell` containing top `.chrome-bar`, left `DocumentOutlineRail` (with section counter and rail-bottom saved status), center `.writing-column` (`writing-column--paper` max-width `794px`, with header word count), right `A4PreviewPane`, and `#print-export-root` (no bottom status bar).
- **Presentation Editor (`PresentationEditor.tsx`)**: `.pw-print-shell` containing top `.chrome-bar`, left slide list rail (with rail-bottom saved status), center slide editor + speaker notes (with header word count), right 16:9 `slide-sheet` preview, and `#print-export-root` (no bottom status bar).

### Required UI States
- **Empty Library**: Clear creation prompts (`New Document`, sample loaders, or file import) when `items.length === 0`.
- **Search / Filter No-Results**: Explicit zero-match state with a one-click filter reset action.
- **Preflight Warning & Ready Banners**: Amber warning containers (`bg-light-warning-bg` / `dark:bg-dark-warning-bg`) listing standard codes (`E01`, `E02`, `E04`, `E05`, `C02`, `C04`) with `Fix` buttons; green confirmation banners (`bg-light-success-bg` / `dark:bg-dark-success-bg`) when 0 checks remain.
- **Export Blocked / Locked States**: Disabled muted buttons with clear labels (`Blocked`, `Invalid range`, `Locked` for non-`Approved` Press PDF).
- **Error Notices**: Accessible `role="alert"` inline feedback in danger color tokens (`text-status-danger` / `dark:text-dark-danger`) for invalid page ranges, unreadable PDFs in Step 2 finishing, or import/storage errors.
- **Scrollbars**: Subtle `8px` (`space-2`) track with a `4px` (`space-1`) square-edged thumb (`rounded-sm` / `4px` radius), transparent track/corner, and `scrollbar-gutter: stable` on scrollable panes. Light/Irvantri uses `border-default` at `16%` idle / `36%` hover and `light-primary` at `75%` active; Dark uses `dark-on-surface-muted` at `14%` idle / `32%` hover and `dark-primary` at `75%` active.
- **Focus Rings**: Subtle, tight `2px` outline at `50%`–`55%` primary/danger opacity with `1px` offset (`focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]`)—never `3px` full-opacity glow rings.
- **Dropdowns & Popovers**: All menus (`CustomSelect`, `WorkspaceContextMenu`, `#new-document-popover`, `DocumentOutlineRail` menus, `#slash-menu`) share a single spec: `4px` trigger gap (`mt-1` / `mb-1`), `rounded-md`, `p-1.5` container padding with `gap-0.5`, `border-border-subtle`, and `shadow-[0_10px_28px_rgba(15,23,42,0.12)]`. Menus match their trigger width by default (`left-0 right-0`); when wider content requires expansion (e.g., Library Format, Status, and Sort dropdowns where narrow triggers would truncate labels or count badges), menus expand symmetrically centered (`left-1/2 -translate-x-1/2 min-w-full w-max`). Library Format, Status, and Sort dropdown lists omit checkmarks.
- **Header Brand Shortening**: All top-bar headers (`DocumentEditor`, `PresentationEditor`, and the collapsed `56px` Studio Launchpad bar) display `Pageworks`; only the expanded Studio Launchpad hero displays the full `Standards Pageworks` title.
- **Editor Panel Header Parity**: Left and right rail headers in both `DocumentEditor` (`DocumentOutlineRail.tsx`, `A4PreviewPane.tsx`) and `PresentationEditor` share identical height (`min-h-[44px] px-space-3 py-1.5`), mirrored counter/label placement (`Outline` + `1/N` on left; `1/N` + `Page Preview` on right), and matching subtle central-edge auto-hide tabs (`w-5 h-10`, `w-3.5 h-3.5` chevrons).
- **Fixed-Table Overflow Guardrail**: In `table-fixed` tables (such as the Workspace Library explorer table), narrow columns like `Code` (`w-36`) must pair `truncate` with a `title` tooltip—never bare `whitespace-nowrap`—so long identifiers (e.g., `IS-STD-001-COPY`) never overlap adjacent columns.

---

## 6. Finalized UI Areas

The following UI surfaces and print geometries are finalized—**do not alter their layout, tokens, or CSS rules unless explicitly authorized by a handoff:**

- **Top Chrome Bar (`.chrome-bar`)**: Editor header structure, document status/version badges (`#topbar-version-badge`, `#topbar-status-badge`), and `irvantri` tonal overrides.
- **4-Mode Theme Toggle**: `ThemeIcon` mapping (`light` Sun, `irvantri` Swatch, `dark` Moon, `system` Monitor) and cycle order (`light → irvantri → dark → system`).
- **Shared Primitives**: `ConfirmDialog.tsx`, `CustomSelect.tsx`, and `StatusBadge.tsx`.
- **A4 & 16:9 `@media print` Sheet Geometry (`src/index.css`)**:
  - `.a4-sheet` (`595px × 842px`) and `.slide-sheet` (`960px × 540px`) screen preview & normative font overrides.
  - `.pw-print-shell > :not(#print-export-root), dialog, dialog::backdrop { display: none !important; }`.
  - `#print-export-root .pw-print-page` page breaking with `:last-child { break-after: auto; }` (prevents trailing blank pages).
  - `.pw-print-a4` (`210mm × 297mm`, `16mm` padding), `html.pw-print-doc-press .pw-print-a4` (`216mm × 303mm`, `19mm` padding, `-3mm` dashed crop outline), and `.pw-print-slide` (`960px × 540px`).

### Alignment, Width & Height Standard
- **Dropdown & Popover Alignment:** Every dropdown list (`CustomSelect`) and trigger-anchored popover (`#new-document-popover`) centers horizontally against its trigger (`left-1/2`, `translateX(-50%)`) with automatic `8px` viewport-edge clamping; fallback to flush-left or flush-right only when centering would clip off-screen.
- **Dropdown Width:** Match trigger width (`w-full`) by default; expand wider (`min-w-full w-max max-w-[calc(100vw-16px)]`, centrally aligned) only when narrow triggers would truncate option labels or count badges.
- **Height Scale (3 Desktop Tiers + 44px Touch Floor):** Keep `min-h-space-11` (`44px`) on mobile (`< md`). On desktop (`md+`), use only 3 tiers:
  - **Compact (`30px` / `md:min-h-[30px]`):** Icon-only buttons, outline/slide rows, row `⋮` buttons, and dropdown/context menu rows.
  - **Toolbar (`36px` / `min-h-[36px]`):** Toolbar filter/sort/preview `<CustomSelect>` triggers and secondary inline controls.
  - **Standard / Header (`44px` / `min-h-[44px]`):** All rail headers (`Outline`, `Page Preview`, `Slides`, `Slide Preview`, `WorkspacePreviewRail`), form inputs, and primary CTA buttons (`48px` reserved for `.chrome-bar` top bars and expanded Launchpad hero CTAs).
- **Central-Edge Auto-Hide Tabs:** Standardized everywhere to `w-5 h-10` (`20×40px`) with `w-3.5 h-3.5` chevrons.
- **Elevation Tokens (`src/index.css`):** Standardize on 3 tiers: `--shadow-card`, `--shadow-popover`, and `--shadow-dialog`.
- **Naming & Casing:** Use `Backup JSON` for full-workspace backup and `Export JSON` (or `Export JSON (.pageworks.json)`) for single/selected-item exports; use Sentence case for filter selects (`All formats`, `All statuses`, `Recently updated`) and Title Case for panel/dialog headers (`Page Preview`, `Slide Preview`, `Export Document`, `Export 16:9 Presentation`).
- **Irvantri Theme Differentiation:** Cool glacial blue-tinted studio canvas (`#EEF4FC`), blue-tinted side rails (`#E6EFFB` / `#C8D8F0`), tinted table headers (`#EBF2FC`), cobalt blueprint hero (`#073A7A`), `#DE0029` crimson hairline, and `#DCE6FA` top chrome bars.
