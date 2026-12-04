# DECISIONS.md — Architecture & Workflow Decision Log

> Append-only record of durable "why" decisions so agents across **Antigravity, Claude, Gemini, and Google AI Studio** do not re-debate or accidentally revert settled choices.
> Only add an entry when a non-obvious architectural, security, or workflow trade-off is made.

---

### ADR-001 — Upstream-First Design Token Vendoring (`REC-A04-031`)
- **Date:** 2026-12-03
- **Decision:** Keep `haryirfantri/irvantri-standards` (`Standards Design/02_Assets/AST-D01-02_Design-Tokens.css`) as the single source of truth; sync into `src/styles/irvantri-tokens.css` only via `npm run sync:tokens` and check drift automatically in `.github/workflows/token-drift.yml`.
- **Rationale:** Prevents visual/contrast drift across Light, Irvantri, and Dark modes without requiring private registry auth during Cloudflare Workers Builds.
- **Consequence:** Never hand-edit `src/styles/irvantri-tokens.css`; author upstream token changes in `irvantri-standards` first.

### ADR-002 — Zero-Secret Cloudflare Deploy-Ready Gate via `dist/build-info.json`
- **Date:** 2026-12-03
- **Decision:** Emit `dist/build-info.json` (`sha`, `shortSha`, `branch`, `builtAt`) via `scripts/write-build-info.mjs` chained onto `npm run build` / `bun run build`, and have `.github/workflows/live-smoke.yml` poll `<live-url>/build-info.json` until it matches `${{ github.sha }}` before running Playwright.
- **Rationale:** Cloudflare Workers Builds takes ~1–2 minutes after a merge to `main`. Polling a build-baked manifest verifies the live edge actually serves the exact commit SHA with zero Cloudflare API tokens stored in GitHub Secrets, while leaving protected `vite.config.ts` untouched.
- **Consequence:** Keep `node scripts/write-build-info.mjs` in `package.json`'s `build` script; in agent sessions with Cloudflare MCP, use the Workers Builds API only as a diagnostic fallback when a deploy stalls or fails.

### ADR-003 — Single Canonical Playbook (`AGENTS.md`) + Thin Platform Shims & Symlinked Repo Skills
- **Date:** 2026-12-03
- **Decision:** Keep all rules in `AGENTS.md`, point `CLAUDE.md` and `GEMINI.md` to `@AGENTS.md`, provide a copy-pasteable Google AI Studio System Instruction in `AGENTS.md §7`, and store the 4 Pageworks-specific skills once in `.agents/skills/` with `.claude/skills` symlinked to `../.agents/skills`.
- **Rationale:** Eliminates rule drift across 4 development platforms while avoiding copying unrelated Stitch/`shadcn-ui` skills from `irvantri-standards`.
- **Consequence:** Edit only `AGENTS.md` for rule changes and `.agents/skills/*/SKILL.md` for skill changes; enforced by `scripts/check-static.mjs`.

### ADR-004 — Strict TypeScript, Deterministic Static Gate & Pure `src/utils/` Separation
- **Date:** 2026-12-03
- **Decision:** Enable `"strict": true` in `tsconfig.json`, enforce UI/bundle invariants (`focus-visible:outline`, Heroicons-only, no `window.alert`/`confirm`/`open`, lazy-load boundaries, `< 500 kB` JS chunks, `metadata.json` hygiene) via `scripts/check-static.mjs`, and keep domain logic unit-testable in `src/utils/*.test.ts`.
- **Rationale:** Catches browser-built AI Studio drift and regressions deterministically in ~20s CI before merge.
- **Consequence:** All PRs (including Google AI Studio syncs) must target a feature branch → PR and pass `npm run check` (`CI` + `Browser E2E verification`) before merging to `main`.

### ADR-005 — Scoped Print DOM Invariant & Lazy-Loaded Heavy Modules
- **Date:** 2026-12-03
- **Decision:** Keep `#print-export-root` as a direct child of `.pw-print-shell` (verified in Playwright `@media print` E2E via `pdf-lib` dimension checks) and keep `DocumentEditor`, `PresentationEditor`, and `src/utils/pdfFinish.ts` (`pdf-lib`) dynamically imported.
- **Rationale:** `@media print` hides `.pw-print-shell > :not(#print-export-root)` to prevent editor chrome leakage, and dynamic imports keep the initial Workspace Home bundle under 500 kB.
- **Consequence:** Never wrap `#print-export-root` in an extra container div or add static imports of the editors or `pdfFinish.ts`.

### ADR-006 — Diagram SVG Safety by Re-Serialization; Styling Preset Stays Optional
- **Date:** 2026-12-03
- **Decision:** `src/utils/diagramSvg.ts` parses embedded `SVG` into a small tree and re-serializes only allowlisted elements/attributes (no DOM, so it runs identically in `node:test`). Safety and palette violations (`E05 §5.6.4`: scripts, event handlers, `<foreignObject>`, `SMIL`, external references, off-palette colors, plus embedded `<image>`, gradients, and DTD entity subsets) are stripped at render and raise a blocking preflight issue with a `sanitize-svg` quick-fix. Node/connector/label styling (`B05 §5.2.1`) is offered as an opt-in preset (slash menu) and is not a blocking check.
- **Rationale:** Re-serialization cannot leak markup the parser did not recognise, and keeping the raw upload until the author applies the fix preserves the "stripped AND Export Block" semantics without silent data changes. Node/connector detection is heuristic, so blocking on it would produce false Export Blocks; `PreflightIssue` has no non-blocking severity yet.
- **Consequence:** The diagram palette (`B02 §5.1.1`, `§5.2.1`, `§5.3.1`) is mirrored in `DIAGRAM_PALETTE_HEX` and guarded by a drift test against `src/styles/irvantri-tokens.css`; palette changes still flow upstream-first (`REC-A04-031`). `A4PreviewPane` is lazy-loaded inside `DocumentEditor`, while `WorkspacePreviewRail` renders the cover preview on Workspace Home.

### ADR-007 — Formal Document Output Follows the TPL-E01-06 Master; In-House Pagination
- **Date:** 2026-12-03
- **Decision:** The formal document output (cover, running header and footer, back page, status marking, body styles) matches the retired `TPL-E01-06` Formal Document Master HTML, which the Owner named as the target. Pages render at true A4 size in `mm` through one `A4PageFrame` shared by the preview, the Workspace rail and the print export. Flowing pagination across pages is built in-house in `src/utils/` (Owner's choice over adopting Paged.js).
- **Rationale:** The master already conforms to `E01`, `E02` and `B04`, and Pageworks was out of line on `E01 §5.1.1`, `§5.2.2` and `E02 §5.3.1`. Rendering in `mm` removes the old `595 px` preview vs `210 mm` print mismatch. An in-house paginator keeps React rendering, the `500 kB` chunk budget and `node:test` coverage.
- **Consequence:** The paper colours are a copy of the `AST-D01-02` `:root` tier inside `.pw-doc-page`, `.slide-sheet`, and `.pw-launchpad-paper`, guarded by a drift test in `documentFrame.test.ts`, so dark and Irvantri UI themes never tint document or slide output.

### ADR-008 — Measured Flowing Pagination for Formal Documents
- **Date:** 2026-12-03
- **Decision:** Prose that is taller than the `170 × 225 mm` body box continues on further pages. `A4FlowMeasurer` renders each body page once in a hidden, unclipped `170 mm` column (portalled outside the app shell, hidden in print), tags blocks, list items and table rows with their Markdown source line (`data-pw-line`), and hands the measured boxes to the pure `layoutFlow` in `src/utils/flowLayout.ts`. The resulting line breaks (`DocumentFlow`) feed `expandSectionsToA4Pages(sections, flow)`, so the preview, the print export, Contents page numbers, cross-reference page numbers and the checks all use one set of pages.
- **Rationale:** Measuring real layout keeps preview and print identical without a second layout engine or a new dependency, and keeps the break rules (`break-after: avoid` on headings and captions, unsplit table rows, repeated table headers, `\pagebreak`) unit-testable in `node:test`. Breaks are stored as source lines, so a page is still plain Markdown and the renderer is unchanged apart from opt-in line tags.
- **Consequence:** Paragraphs, callouts, quotes, code blocks, figures and sign-off blocks move whole to the next page; a block taller than one body box is flagged as an `E01 §5.2` check that blocks export instead of being clipped (closes defect audit H4). Splitting long paragraphs by line (the master's `orphans`/`widows: 2`) and page-foot footnotes are not done yet.

### ADR-009 — Offline-First PWA, Self-Hosted Noto Fonts, Single-Source Tokens & Press Proof Geometry
- **Date:** 2026-12-03
- **Decision:** Vendor the 13 static B03 Noto TrueType fonts + `OFL.txt` and `AST-B01-19..23` icons into `public/`, emit a zero-dependency precaching service worker (`dist/sw.js` via `scripts/write-sw.mjs`), enforce strict CSP (`public/_headers`), map `@theme inline` directly to canonical `var(--is-*)` variables with explicit `data-theme="light"|"irvantri"|"dark"`, and render Press PDF at `230 × 317 mm` (`E01 §5.3.4`) with `3 mm`-offset crop marks, on-screen Press Preview (`E01 §5.5.7`), and automatic `TrimBox`/`BleedBox` injection in `pdfFinish.ts`.
- **Rationale:** Eliminates external Google Fonts network dependency so the app truly works offline, prevents FOUC with synchronous `public/theme-init.js` under strict CSP `script-src 'self'`, ensures `irvantri-tokens.css` directly governs rendered UI colors across all three themes, and brings browser press output into exact geometric parity with `irvantri-standards/tools/press_export.py` (while documenting `tools/press_export.py` for CMYK PDF/X-4).
- **Consequence:** Keep `node scripts/write-sw.mjs` chained on `npm run build` (never precache `/build-info.json` or `/sw.js`), keep `public/theme-init.js` external (never inline `<script>` under strict CSP), and never hand-edit `src/styles/irvantri-tokens.css`.

### ADR-010 — Compact `asset:<id>` Figure References Backed by `FormalDocumentDraft.assets`
- **Date:** 2026-12-03
- **Decision:** Embedded images and SVG diagrams (file picker, drag-drop, normative diagram preset, pasted `data:image/...`, and imported Markdown) are stored in an optional `assets?: Record<string, string>` map on `FormalDocumentDraft` keyed by a readable slugged ID (e.g., `code-generated-image-1.png`), while prose sections reference them via standard Markdown `![Alt](asset:code-generated-image-1.png)`. Legacy inline `data:image/...` URIs remain fully supported and are automatically extracted on draft open without bumping `updatedAt`. Portable `.md` export expands `asset:<id>` links to standard CommonMark reference-style definitions (`![Alt][id]` + `[id]: data:...` at file bottom) and `.md` import hoists them back into `draft.assets`.
- **Rationale:** Storing raw base64 payloads inline in `<textarea>` prose dumped tens of thousands of characters onto a single line and slowed cursor/line-number DOM measurements. Keeping 1:1 Markdown line indices intact preserves `preflight.ts`, `A4FlowMeasurer` (`data-pw-line`), cross-reference anchors, and `sanitize-svg` quick-fixes without introducing a virtual editor buffer.
- **Consequence:** Uploaded assets persist in `draft.assets` (and `.pageworks.json` backups) until explicitly deleted or removed via **Clean up unused** in the Left Rail `Assets` tab (`DocumentAssetsPanel.tsx`)—never pruned automatically on keystrokes or navigation, preserving Cut/Paste, Undo, and pre-uploaded files. Authors insert existing or newly uploaded files in-flow via the focused inline `AssetPickerPopover` inside `#slash-menu` (`/` or gutter `+`). All figure consumers (`A4MarkdownRenderer`, `A4FlowMeasurer`, `preflight.ts`, `findRasterFiguresInSections`, `applyDraftLineFix`, `exportFiles.ts`) resolve `asset:<id>` through `src/utils/figures.ts` and `src/utils/figureAssets.ts`.


