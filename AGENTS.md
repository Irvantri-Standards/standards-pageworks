# AGENTS.md — Standards Pageworks Operating Rules

This repository hosts **Standards Pageworks**, an offline-first React + TypeScript authoring workspace for controlled A4 formal documents (`Formal Document`) and 16:9 presentations (`16:9 Presentation`) with live normative preflight verification.

All AI Studio Build mode handoffs and contributors must follow these rules.

---

## 1. Read-First Protocol

Before modifying any code:
1. Read `AGENTS.md`, `HANDOFF.md`, `DECISIONS.md`, `ARCHITECTURE.md`, and the relevant governing docs (`PRD.md`, `ROADMAP.md`, `DESIGN.md`).
   - **Cross-Platform Continuity:** `HANDOFF.md` holds the active session baton (branch, WIP, next steps) and `DECISIONS.md` holds durable architectural "why" choices across Antigravity, Claude, Gemini, and Google AI Studio.
   - **Standards-First Single Source of Truth (`REC-A04-031`):** `haryirfantri/irvantri-standards` (**Standards Design**) is the single authoritative source of truth for brand marks (`A03`, `B01`), colors & themes (`B02`), typography (`B03`), grids/heights/elevation (`B04`), design tokens (`D01`, `AST-D01-01`/`02`), interface chrome (`D03`, `D04`), and document/presentation output rules (`E01`–`E05`). Any future design-system or output-standard change MUST be authored in `irvantri-standards` first (via PR + `make check`), then vendored into `src/styles/irvantri-tokens.css`.
2. Inspect the exact target files in scope—never assume symbols, `localStorage` keys, or CSS tokens without reading them.
3. Verify whether any target file is listed under **Protected Working Areas** (`ARCHITECTURE.md` §5) or **Finalized UI Areas** (`DESIGN.md` §5). Do not alter protected/finalized areas unless the handoff explicitly authorizes it.

---

## 2. Diff & Scope Discipline

- **One concern per handoff**: Keep changes tightly scoped to the requested bug fix, feature, or refactor.
- **No unsolicited restyling**: Do not change colors, typography, spacing, or unrelated layout regions outside the active task.
- **No unsolicited dependencies**: Do not add, upgrade, or remove packages in `package.json` unless explicitly specified in the task scope.
- **No silent mock fallbacks**: Never mask runtime errors, invalid user input, or storage/import failures with hardcoded mock data or silent fallbacks. Surface explicit validation or error notices instead.
- **Pure logic stays in `src/utils/`**: Keep validation rules, serialization, selection math, and export/print helpers decoupled from React view components so they remain unit-testable via `node:test`.
- **Prioritise modularisation for size & speed**: Keep new UI features and domain helpers cleanly split into focused modules without affecting functionality, and lazy-load heavy optional dependencies (such as `pdf-lib` and secondary editor views) to keep Vite chunks under 500 kB. Refactor legacy oversized files in dedicated handoffs rather than bundling them into unrelated bug fixes.
- **Enforce cross-view chrome parity**: Whenever refining a shared chrome pattern (rail headers, central-edge auto-hide tabs, `Export` badges, dropdowns/popovers, modals, or running headers), apply the same standard across all views that share it (`WorkspaceHome`, `DocumentEditor`, `PresentationEditor`) so no view drifts behind.
- **Keep `bun.lock` in sync for Cloudflare**: Whenever `package.json` changes outside AI Studio, regenerate and commit `bun.lock` (`npx --yes bun install`) so Cloudflare's `bun install --frozen-lockfile` never fails, and keep `package-lock.json` untracked/ignored.

---

## 3. Forbidden Actions

- **Do NOT modify `vite.config.ts` guards**: Never remove the `copy-unbundled-src-assets` plugin or alter the `DISABLE_HMR` (`hmr` / `watch`) configuration.
- **Do NOT mix icon libraries**: All UI icons must be **Heroicons v2.0** (24×24 outline, `strokeWidth="1.5"`) exported from `src/components/Icons.tsx` (never inline `<svg>` in other components or import `lucide-react`/other icon packs).
- **Do NOT commit secrets or API keys**: Never hardcode credentials, tokens, or private keys in source files or `.env.example`.
- **Do NOT use `window.alert`, `window.confirm`, or `window.open`**: Use the shared `ConfirmDialog` (`src/components/ConfirmDialog.tsx`) and inline status/error notices.
- **Do NOT bypass preflight gates**: Digital PDF and Approved-only Press PDF exports must respect normative preflight checks (`src/utils/preflight.ts`).
- **Do NOT statically import heavy lazy-loaded modules**: Keep `DocumentEditor`, `PresentationEditor`, `src/utils/pdfFinish.ts` (`pdf-lib`), and `src/utils/workspaceImport.ts` dynamically imported so the initial Workspace Home bundle stays lean.

---

## 4. Verification Commands

Run these commands from the repository root after every code change:

```bash
# Type-check with zero emitted files (from package.json)
npm run lint          # runs: tsc --noEmit

# Production bundle check (from package.json)
npm run build         # runs: vite build
```

### Unit Tests (`node:test`)

Twenty unit test suites exist in `src/utils/`:
- `src/utils/workspace.test.ts`
- `src/utils/workspaceSelection.test.ts`
- `src/utils/exportFiles.test.ts`
- `src/utils/storage.test.ts`
- `src/utils/markdownTable.test.ts`
- `src/utils/markdownInline.test.ts`
- `src/utils/crossReferences.test.ts`
- `src/utils/figures.test.ts`
- `src/utils/figureAssets.test.ts`
- `src/utils/diagramSvg.test.ts`
- `src/utils/preflight.test.ts`
- `src/utils/pdfFinish.test.ts`
- `src/utils/theme.test.ts`
- `src/utils/launchpadMorph.test.ts`
- `src/utils/documentSections.test.ts`
- `src/utils/documentFrame.test.ts`
- `src/utils/flowLayout.test.ts`
- `src/utils/coverFields.test.ts`
- `src/utils/snippets.test.ts`
- `src/utils/urlRoute.test.ts`

Run all unit tests, static gates, and token drift checks via `package.json`:

```bash
npm run check                         # umbrella: lint + test + build + check:static -- --check-dist
npm test                              # runs: tsx --test src/utils/*.test.ts
npm run check:static -- --check-dist  # static checks + < 500 kB chunk budget
npm run sync:tokens -- --check        # verify irvantri-tokens.css matches irvantri-standards
```

---

### Live Website Smoke-Test (Cloudflare Deploy-Ready Gate)

- **Live Deployment URL**: `https://standards-pageworks.haryirfantri.workers.dev/`
- **Deploy Manifest**: `npm run build` / `bun run build` writes `dist/build-info.json` (`sha`, `shortSha`, `branch`, `builtAt`).
- **Wait before testing**: Cloudflare Workers Builds typically takes **1–2 minutes** after merging to `main`. Never run a live smoke test before verifying `build-info.json` serves the merged commit SHA:
  - **Automated (GitHub Actions)**: `.github/workflows/live-smoke.yml` automatically polls `https://standards-pageworks.haryirfantri.workers.dev/build-info.json` until it matches `${{ github.sha }}` (up to 5 minutes) and then runs the Playwright + `axe-core` + `@media print` suite.
  - **Local CLI**: `npm run smoke:live -- --wait-for-sha $(git rev-parse HEAD)`
  - **Agent sessions with Cloudflare MCP**: If a deploy stalls or fails, inspect Workers Builds history/logs via Cloudflare MCP (`GET /accounts/{accountId}/builds/workers/{external_script_id}/builds`). *(Docs-only commits may skip the live browser pass.)*

---

## 5. Handoff Completion Checklist

Before concluding any task:
- [ ] Only files within the authorized handoff scope were modified or created.
- [ ] All relevant `src/utils/*.test.ts` tests pass (add/update tests for any changed pure logic).
- [ ] `npm run lint` (`tsc --noEmit`) passes with 0 errors.
- [ ] `npm run build` (`vite build`) succeeds cleanly.
- [ ] `npm run check:static -- --check-dist` passes: zero duplicate JSX `className` attributes, `100%` `focus-visible:outline` button coverage (`D04 §5.2.4` `2px` outline), Heroicons v2.0-only icons, no `window.alert`/`confirm`/`open`, lazy-load boundaries intact, and all JS chunks `< 500 kB`.
- [ ] If `package.json` dependencies changed, `bun.lock` was regenerated (`npx --yes bun install`) and committed.
- [ ] Refresh `HANDOFF.md` with current branch/task state and next steps (and append to `DECISIONS.md` only if a durable architectural or workflow trade-off was made).
- [ ] For code/UI handoffs, a targeted live website check passed on `https://standards-pageworks.haryirfantri.workers.dev/` after deploy.
- [ ] Report a clear diff summary of modified/created files.

---

## 6. Agent Skills & Guardrails

- [archify explainer: on-demand]
- [archify pr: on-demand]
- **`archify` / `archify-pr`:** Use for internal engineering diagrams, PR walkthroughs, and local Code Analysis only. Never substitute Archify styling for `irvantri-standards` tokens (`AST-D01-02`, `D03`, `D04`). Keep `ARCHIFY_UPDATE_CHECK_DISABLED=1` and `ARCHIFY_UPDATE_NOTICE_DISABLED=1` set.
- **`modern-web-guidance`:** Use for React 19, modern web platform APIs, WCAG 2.2 AA accessibility, HTML/SVG sanitization (e.g., imported Markdown/HTML and diagram SVGs), and Chromium `@media print` parity on top of `src/styles/irvantri-tokens.css`.
- **`security-audit`:** Use Guidance mode for focused PR reviews (especially file import parsing, SVG handling, and `localStorage` boundaries) and Full Audit mode only for explicit codebase audits. Keep audit outputs outside this repository (`~/security-audit-skill/...`).
- **Repo-local Pageworks skills (`.agents/skills/`, symlinked to `.claude/skills/`):**
  - `ai-studio-pr-handoff` — audit & verify branches synced from Google AI Studio (`bun.lock`, icons, `metadata.json`, protected files)
  - `add-normative-rule` — TDD workflow for new E01–E05 / C02 / C04 authoring and preflight rules
  - `sync-standards-tokens` — `REC-A04-031` upstream-first token sync from `haryirfantri/irvantri-standards`
  - `verify-print-and-deploy` — `@media print` A4/Press/16:9 PDF geometry & Cloudflare `build-info.json` deploy-ready smoke checks
- **Engineering & verification skills (`domain-modeling`, `codebase-design`, `improve-codebase-architecture`, `tdd`, `diagnosing-bugs`, `writing-for-agents`, `verification-before-completion`):** Follow these for pure `src/utils/` module design, behavior-first tests, root-cause debugging, and fresh verification evidence before any completion claim; keep `haryirfantri/irvantri-standards` (`Standards Design/`) authoritative for design tokens and normative output rules (`REC-A04-031`).

---

## 7. Multi-Platform Development Protocol

`AGENTS.md` is the single authoritative instruction file across all four platforms used to develop Standards Pageworks:

| Platform | Auto-loaded entry file | Recommended role & verification path |
| :--- | :--- | :--- |
| **Antigravity** | `AGENTS.md` | Full local `npm run check`, GitHub PRs, and Cloudflare MCP diagnostics |
| **Claude** *(Code / Web)* | `CLAUDE.md` → `@AGENTS.md` | Local `npm run check` and feature-branch PRs |
| **Gemini** *(CLI / Code Assist)* | `GEMINI.md` → `@AGENTS.md` | Local `npm run check` and feature-branch PRs |
| **Google AI Studio** *(Build mode)* | Paste system instruction below; uses `metadata.json` | Interactive UI prototyping; **always sync to a feature branch → PR** (never directly to `main`) so GitHub Actions verifies `bun.lock`, strict `tsc`, unit tests, static checks, and Playwright E2E before Cloudflare deploys |

### Cross-Platform Context Switching (`HANDOFF.md` + `DECISIONS.md`)

Chat history does not transfer across platforms; Git is the shared memory:
- **Before leaving a platform mid-task:** Commit WIP to the feature branch and ask the agent to overwrite `HANDOFF.md` (current status, exact next steps, open questions) and append to `DECISIONS.md` if a durable trade-off was decided.
- **When starting on a new platform:** Pull the branch and read `AGENTS.md`, `HANDOFF.md`, and `DECISIONS.md` before making changes.
- **Proactive Agent Reminder Rule:** Gently offer a brief 1-line reminder to refresh `HANDOFF.md` (and append to `DECISIONS.md` if relevant) at natural breakpoints—never on every trivial reply:
  1. Right after a feature, bug fix, or PR is **completed or merged**
  2. Whenever a **non-obvious architectural, security, or workflow trade-off** is settled in chat *(suggest an ADR in `DECISIONS.md`)*
  3. After **~4–6 substantive implementation turns** without updating `HANDOFF.md`, or whenever the developer signals pausing, wrapping up, or switching platforms

### Google AI Studio System Instruction (Copy-Paste Once)

```text
Read AGENTS.md, HANDOFF.md, DECISIONS.md, ARCHITECTURE.md, and DESIGN.md before editing any file.
- Keep diffs tightly scoped; do not restyle unrelated UI or edit Protected Working Areas (ARCHITECTURE.md §5) unless explicitly requested.
- Never modify vite.config.ts guards (copy-unbundled-src-assets, DISABLE_HMR) or add unsolicited packages to package.json (Cloudflare builds use bun install --frozen-lockfile).
- Never edit src/styles/irvantri-tokens.css manually; tokens are vendored from haryirfantri/irvantri-standards.
- Use Heroicons v2.0 (24x24 outline, strokeWidth="1.5") via src/components/Icons.tsx only; never import lucide-react or inline <svg> in other components.
- Every <button> must include focus-visible:outline (or FOCUS_RING); never use window.alert/confirm/open (use ConfirmDialog).
- Keep DocumentEditor, PresentationEditor, src/utils/pdfFinish.ts, and src/utils/workspaceImport.ts dynamically imported and #print-export-root a direct child of .pw-print-shell.
- Keep metadata.json requestFramePermissions empty.
- Proactively remind the developer (1 line) to refresh HANDOFF.md / DECISIONS.md after completing a task, settling a major trade-off, or every ~4-6 substantive edit turns.
```
