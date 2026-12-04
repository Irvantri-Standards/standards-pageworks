# AGENTS.md — Standards Pageworks Operating Rules

**Standards Pageworks** is an offline-first React + TypeScript authoring workspace for controlled A4 formal documents (`Formal Document`) and 16:9 presentations (`16:9 Presentation`) with live normative preflight verification.

These rules bind every AI platform and human contributor. The workflow follows the Multi-Platform AI-Assisted Development Standard v2 ([ADR 0011](docs/adr/0011-adopt-development-standard-v2.md)). This file stays under 150 lines (enforced by `npm run check:static`); put detail in `ARCHITECTURE.md`, `DESIGN.md` or `docs/adr/`.

---

## 1. Before You Edit

1. Read the GitHub issue you are working on, its PR and handoff note if any, and the ADRs it links ([index](docs/adr/README.md)). Read current state from GitHub (open PRs, recent commits), never from memory.
2. Read `ARCHITECTURE.md` for code tasks, `DESIGN.md` only for UI tasks, and `PRD.md` / `ROADMAP.md` when scope is unclear.
3. Inspect the exact target files. Never assume symbols, `localStorage` keys or CSS tokens without reading them.
4. Check whether a target file is a **Protected Working Area** (`ARCHITECTURE.md` §5) or a **Finalized UI Area** (`DESIGN.md` §5). Leave those alone unless the issue puts them in scope.
5. **Standards first (`REC-A04-031`):** `haryirfantri/irvantri-standards` (**Standards Design**) is the single source of truth for brand marks (`A03`, `B01`), colors & themes (`B02`), typography (`B03`), grids/heights/elevation (`B04`), design tokens (`D01`, `AST-D01-01`/`02`), interface chrome (`D03`, `D04`) and document/presentation output rules (`E01`–`E05`). Change them there first (PR + `make check`), then vendor into `src/styles/irvantri-tokens.css`.

---

## 2. Workflow & Scope Discipline

- **One issue → one branch → one PR.** Branch `<type>/<issue#>-<slug>` from current `main`; the PR says `Closes #<issue>`. Never commit to `main` (the ruleset blocks it) and never merge your own PR: the Owner merges.
- **Say which agent did it.** Every platform works under the Owner's GitHub account ([ADR 0016](docs/adr/0016-single-owner-identity.md)), so name your platform in the PR body and end commits with a `Co-Authored-By:` trailer naming it wherever the platform allows.
- **Risk class** (label `risk:R0`/`R1`/`R2`): R0 docs, copy, tests · R1 ordinary code · R2 paths in `.github/CODEOWNERS`, dependencies, CI, storage, import/parsing, these rules. A reviewer may raise the class, never lower it.
- **One concern per PR.** Never bundle a bug fix with restyling or a refactor. If the scope must grow, stop and comment on the issue.
- **No unsolicited restyling.** Do not change colors, typography, spacing or unrelated layout outside the task.
- **No unsolicited dependencies.** Do not add, upgrade or remove packages unless the issue says so (lockfile rule in §3).
- **No silent mock fallbacks.** Never mask runtime errors, invalid input, or storage/import failures with mock data or silent fallbacks; show explicit validation or error notices.
- **Pure logic stays in `src/utils/`.** Validation, serialization, selection math and export/print helpers stay out of React views so `node:test` covers them. Add or update tests for changed logic.
- **Modularise for size & speed.** Keep features in focused modules, lazy-load heavy optional code, and refactor oversized legacy files in dedicated PRs.
- **Cross-view chrome parity.** A change to a shared chrome pattern (rail headers, central-edge auto-hide tabs, `Export` badges, dropdowns/popovers, modals, running headers) applies to every view that shares it (`WorkspaceHome`, `DocumentEditor`, `PresentationEditor`).
- **Stopping mid-task.** Commit WIP to the branch and leave a handoff note on the PR (or the issue): state, what was verified, what is not done and why, the next step, gotchas.
- **Decisions.** When a non-obvious architectural, security or workflow trade-off is settled, add an ADR in `docs/adr/` (next number, listed in the index) in the same PR. Reverse a decision with a new ADR that supersedes it.
- **Status report.** End every session with **Done**, **Not done and why**, **Next**.

---

## 3. Project Rules

Each rule states why it exists and what enforces it. "Review" means no automated check yet.

| Rule | Why | Enforced by |
| --- | --- | --- |
| Icons are Heroicons v2.0 (24×24 outline, `strokeWidth="1.5"`) exported from `src/components/Icons.tsx`; no inline `<svg>` elsewhere, no `lucide-react` or other icon packs | One icon set with consistent stroke and size | `check:static` |
| No `window.alert` / `window.confirm`; use `ConfirmDialog` (`src/components/ConfirmDialog.tsx`) and inline notices | Accessible, themed, testable dialogs | `check:static` |
| Every focusable element shows a solid 2px focus ring; never remove it without a replacement, never make it translucent | Visible keyboard focus, `D04 §5.2.4` | Global `:focus-visible` style in `src/index.css`; E2E keyboard walk; `check:static` (translucent rings) |
| `DocumentEditor`, `PresentationEditor`, `src/utils/pdfFinish.ts` (`pdf-lib`) and `src/utils/workspaceImport.ts` stay dynamically imported | Keeps the initial Workspace Home bundle lean ([ADR 0005](docs/adr/0005-print-dom-invariant-lazy-modules.md)) | `check:static` |
| Initial entry JS ≤ 150 kB gzipped; each lazy chunk ≤ 200 kB gzipped | Load speed on first visit and on opening an editor or export | `check:static --check-dist` |
| `#print-export-root` stays a direct child of `.pw-print-shell` | `@media print` hides every other child ([ADR 0005](docs/adr/0005-print-dom-invariant-lazy-modules.md)) | E2E print test |
| Digital PDF and Approved-only Press PDF exports respect normative preflight (`src/utils/preflight.ts`) | Output must conform to `E01`–`E05` | Unit tests; review |
| Never hand-edit `src/styles/irvantri-tokens.css`; sync with `npm run sync:tokens` | Tokens are vendored from upstream ([ADR 0001](docs/adr/0001-upstream-first-token-vendoring.md)) | `token-drift.yml`; CODEOWNERS |
| Keep the `copy-unbundled-src-assets` plugin in `vite.config.ts` | Root-relative `/src/assets/...` URLs must resolve in production builds | `check:static`; CODEOWNERS |
| Keep the `DISABLE_HMR` (`hmr` / `watch`) handling in `vite.config.ts` | Stops flicker and CPU use while AI Studio agents edit | `check:static`; CODEOWNERS |
| `metadata.json` `requestFramePermissions` stays `[]` | Least privilege in AI Studio | `check:static` |
| One bun version, pinned in `package.json` `packageManager`. A dependency change ships with `bun.lock` regenerated by that exact version (`npx --yes bun@<version> install`); `package-lock.json` stays untracked | Cloudflare builds run `bun install --frozen-lockfile` with that version; a different bun can write a different lockfile | `check:static` (pin + every `setup-bun` reads it); CI frozen install; `.gitignore` |
| `wrangler` stays an exact version in `devDependencies`; upgrade it in its own PR | Workers Builds deploys with `npx wrangler`, so this pin decides the deploy tool ([#71](https://github.com/haryirfantri/standards-pageworks/issues/71)) | `check:static` |
| No secrets or API keys in source or `.env.example` | The repository is public | GitHub secret scanning + push protection |

---

## 4. Verification Commands

```bash
npm run check                         # tsc --noEmit + unit tests + build + check:static --check-dist
npm test                              # tsx --test src/utils/*.test.ts
npm run check:static -- --check-dist  # §3 rules, doc references, chunk budget (needs a build)
npm run sync:tokens -- --check        # irvantri-tokens.css matches irvantri-standards
```

CI runs `verify` and `e2e` on every PR; both are required to merge. `e2e` runs the browser suite (Playwright + `axe-core` + `@media print`) when a PR changes browser-relevant files and passes straight away otherwise. A weekly token-drift job opens or updates a `chore/sync-design-tokens` PR when upstream tokens change.

---

## 5. Completion Checklist

- [ ] Only files in the issue's scope changed, and every deletion is intended.
- [ ] `npm run check` passes, or the PR says it was not run locally and why.
- [ ] Tests added or updated for changed `src/utils/` logic.
- [ ] Dependency change: `bun.lock` regenerated and committed. Token change: synced, not hand-edited.
- [ ] PR from a feature branch with `Closes #<issue>`, risk class and evidence; ADR included if a decision changed.
- [ ] Code/UI changes: live smoke passed after deploy (§6).
- [ ] Status report: Done / Not done and why / Next.

---

## 6. Deploy & Live Smoke

- **Production:** `https://standards-pageworks.haryirfantri.workers.dev/`, deployed by Cloudflare Workers Builds from `main` in about 1–2 minutes, using the committed `wrangler.jsonc` ([ADR 0014](docs/adr/0014-committed-wrangler-config-and-previews.md)). Change deploy settings only there. Every PR branch also gets a public Worker Preview, linked from the PR's **Workers Builds** check.
- **Build manifest:** `npm run build` writes `dist/build-info.json` (`sha`, `shortSha`, `branch`, `builtAt`) ([ADR 0002](docs/adr/0002-build-info-deploy-gate.md)).
- **Smoke:** `.github/workflows/live-smoke.yml` waits up to 5 minutes for `build-info.json` to serve the merged SHA, then runs the Playwright + `axe-core` + `@media print` suite. Locally: `npm run smoke:live -- --wait-for-sha $(git rev-parse HEAD)`. Docs-only commits skip it.
- **Stalled deploy:** with Cloudflare MCP, inspect Workers Builds history and logs (`GET /accounts/{accountId}/builds/workers/{external_script_id}/builds`).
- **Rollback:** manual, by the Owner, following [`docs/rollback.md`](docs/rollback.md) ([ADR 0015](docs/adr/0015-manual-rollback.md)). A failed live smoke on `main` opens a `regression` issue automatically. Agents never roll production back themselves.

---

## 7. Platforms & Skills

| Platform | Entry file | Role | Why we use it | Last verified |
| --- | --- | --- | --- | --- |
| Antigravity | `AGENTS.md` | Local `npm run check`, PRs, Cloudflare MCP diagnostics | Usage-limit fallback: work moves here when another platform hits its limit | Not yet |
| Claude (Code / Web) | `CLAUDE.md` → `@AGENTS.md` | Local `npm run check`, PRs | Usage-limit fallback: work moves here when another platform hits its limit | 2026-12-05 |
| Gemini (CLI / Code Assist) | `GEMINI.md` → `@AGENTS.md` | Local `npm run check`, PRs | Usage-limit fallback: work moves here when another platform hits its limit | Not yet |
| Google AI Studio (Build) | System instruction below; `metadata.json` | UI prototyping; always syncs to a feature branch → PR | Usage-limit fallback: work moves here when another platform hits its limit; browser-only UI prototyping | Not yet |

- **Repo skills:** `ai-studio-pr-handoff`, `add-normative-rule`, `sync-standards-tokens`, `verify-print-and-deploy`. Edit them in `.agents/skills/` only, then run `npm run sync:skills` to copy them to `.claude/skills/`; `check:static` fails if the copy differs ([ADR 0013](docs/adr/0013-mirror-skills-without-symlink.md)).
- **Global skills** (checked 2026-12-05): `modern-web-guidance` 1.0.3 (React 19, WCAG 2.2 AA, HTML/SVG sanitization, `@media print`) and `verification-before-completion` from `superpowers` 7.0.2, both installed for Gemini/Antigravity. Claude Code gets both from its plugin directory, which shows no version. Engineering skills `domain-modeling`, `codebase-design`, `improve-codebase-architecture`, `tdd`, `diagnosing-bugs` and `writing-for-agents` come from `mattpocock/skills`, pinned at commit `72188b2` (2026-12-04); `security-audit` comes from `cloudflare/security-audit-skill`, pinned at commit `c1c8a8c` (2026-09-14); use its Guidance mode on PRs that touch import parsing, SVG or `localStorage`, and keep its outputs outside the repo. These seven are installed for all platforms: copies in `~/.agents/skills/` (read by Gemini and Antigravity), linked into `~/.claude/skills/` for Claude Code. Upgrade in its own PR that updates this line.
- **Archify** (`archify`, `archify-pr`): internal diagrams and PR walkthroughs only; never substitute its styling for `irvantri-standards` tokens. Update checks are off (`ARCHIFY_UPDATE_CHECK_DISABLED=1`, `ARCHIFY_UPDATE_NOTICE_DISABLED=1`), so it is pinned: `archify` 3.3.4 and `archify-pr` (3.3), installed 2026-12-04 from archify.si at digests sha256:7607f794… and sha256:49fb4562… (full values in the installer lock file, ~/.agents/.skill-lock.json). Upgrade in its own PR that updates this line.
- [archify explainer: on-demand]
- [archify pr: on-demand]

### Google AI Studio System Instruction (Copy-Paste Once)

```text
AGENTS.md is the source of truth; if this instruction and AGENTS.md disagree, AGENTS.md wins.
Before editing, read AGENTS.md §1–§3, the GitHub issue you are working on, and ARCHITECTURE.md (DESIGN.md for UI work).
- Work on one issue and change only files in its scope. Never touch Protected Working Areas (ARCHITECTURE.md §5) or Finalized UI Areas (DESIGN.md §5) unless the issue says so.
- Follow every rule in the AGENTS.md §3 Project Rules table.
- Always sync to a feature branch and open a PR that closes the issue; never sync to main.
- If you stop mid-task, leave a handoff note on the PR. End with: Done / Not done and why / Next.
```
