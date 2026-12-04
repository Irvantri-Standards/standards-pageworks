---
name: ai-studio-pr-handoff
description: >-
  Clean up, audit, and verify a branch synced from Google AI Studio Build mode
  before opening or merging a Pull Request in Standards Pageworks. Use whenever
  changes originated in Google AI Studio or when fixing lockfile/icon/guard drift
  from a browser-built branch.
---

# AI Studio PR Handoff

Use this workflow after syncing changes from **Google AI Studio Build mode** to a feature branch before opening or merging a PR.

## 1. Inspect Scope & Protected Files

Run `git diff --stat origin/main...HEAD` and check whether AI Studio touched any sensitive files unexpectedly:
- **Protected files (`ARCHITECTURE.md §5`)**: `vite.config.ts`, `src/utils/pdfFinish.ts`, `src/utils/storage.ts`, `src/utils/theme.ts`, `src/utils/preflight.ts`, `src/components/ConfirmDialog.tsx`, `src/components/CustomSelect.tsx`, `src/components/StatusBadge.tsx`, `src/components/CommandPaletteDialog.tsx`.
- **Generated / vendored files**: `src/styles/irvantri-tokens.css` (must never be hand-edited; restore or run `npm run sync:tokens`).
- **Config guards**: Verify `vite.config.ts` still contains `copy-unbundled-src-assets` and `DISABLE_HMR`, and `metadata.json` keeps `"requestFramePermissions": []`.

Revert any unsolicited restyling or out-of-scope edits before proceeding.

## 2. Check Dependencies & `bun.lock` Parity

Cloudflare Workers Builds installs with `bun install --frozen-lockfile`.
1. Check `git diff origin/main...HEAD -- package.json`.
2. Remove any unsolicited packages (especially `lucide-react`, `@heroicons/react`, or UI kit dependencies).
3. If legitimate dependencies changed, regenerate and commit `bun.lock` with the bun version pinned in `package.json` `packageManager`:
   ```bash
   npx --yes "bun@$(node -p "require('./package.json').packageManager.slice(4)")" install
   ```
4. Ensure `package-lock.json` is NOT tracked or committed.

## 3. Run the Full Local Gate

```bash
npm run check
npm run sync:tokens -- --check
```

`npm run check` verifies:
- Strict TypeScript (`tsc --noEmit`)
- All `src/utils/*.test.ts` suites (`node:test`)
- Production `vite build` + `dist/build-info.json` + `dist/sw.js`
- `scripts/check-static.mjs --check-dist`:
  - No translucent focus rings (`D04 §5.2.4`); focus visibility is tested by the E2E keyboard walk
  - Heroicons v2.0-only icons via `src/components/Icons.tsx` (no stray inline `<svg>`)
  - Zero `window.alert` / `window.confirm`
  - Lazy-load boundaries (`DocumentEditor`, `PresentationEditor`, `pdfFinish.ts`, `workspaceImport.ts`) & gzipped JS budgets (entry ≤ 150 kB, lazy chunks ≤ 200 kB)
  - `metadata.json` & `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` parity

## 4. Open PR & Confirm CI + E2E

Push the feature branch and open a PR targeting `main` (never push AI Studio changes directly to `main`). Confirm **CI** and **Browser E2E verification** both pass before merging. After merge, confirm **Live deployment smoke test** (`live-smoke.yml`) passes once Cloudflare finishes deploying.
