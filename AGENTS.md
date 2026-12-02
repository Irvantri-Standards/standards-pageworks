# AGENTS.md — Standards Pageworks Operating Rules

This repository hosts **Standards Pageworks**, an offline-first React + TypeScript authoring workspace for controlled A4 formal documents (`Formal Document`) and 16:9 presentations (`16:9 Presentation`) with live normative preflight verification.

All AI Studio Build mode handoffs and contributors must follow these rules.

---

## 1. Read-First Protocol

Before modifying any code:
1. Read `AGENTS.md`, `ARCHITECTURE.md`, and the relevant governing docs (`PRD.md`, `ROADMAP.md`, `DESIGN.md`).
2. Inspect the exact target files in scope—never assume symbols, `localStorage` keys, or CSS tokens without reading them.
3. Verify whether any target file is listed under **Protected Working Areas** (`ARCHITECTURE.md` §5) or **Finalized UI Areas** (`DESIGN.md` §6). Do not alter protected/finalized areas unless the handoff explicitly authorizes it.

---

## 2. Diff & Scope Discipline

- **One concern per handoff**: Keep changes tightly scoped to the requested bug fix, feature, or refactor.
- **No unsolicited restyling**: Do not change colors, typography, spacing, or unrelated layout regions outside the active task.
- **No unsolicited dependencies**: Do not add, upgrade, or remove packages in `package.json` unless explicitly specified in the task scope.
- **No silent mock fallbacks**: Never mask runtime errors, invalid user input, or storage/import failures with hardcoded mock data or silent fallbacks. Surface explicit validation or error notices instead.
- **Pure logic stays in `src/utils/`**: Keep validation rules, serialization, selection math, and export/print helpers decoupled from React view components so they remain unit-testable via `node:test`.

---

## 3. Forbidden Actions

- **Do NOT modify `vite.config.ts` guards**: Never remove the `copy-unbundled-src-assets` plugin or alter the `DISABLE_HMR` (`hmr` / `watch`) configuration.
- **Do NOT mix icon libraries**: All UI icons must remain inline SVGs in `src/components/Icons.tsx`. Do not import `lucide-react` or other third-party icon libraries into components.
- **Do NOT commit secrets or API keys**: Never hardcode credentials, tokens, or private keys in source files or `.env.example`.
- **Do NOT use `window.alert`, `window.confirm`, or `window.open`**: Use the shared `ConfirmDialog` (`src/components/ConfirmDialog.tsx`) and inline status/error notices.
- **Do NOT bypass preflight gates**: Digital PDF and Approved-only Press PDF exports must respect normative preflight checks (`src/utils/preflight.ts`).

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

Three unit test suites currently exist in `src/utils/`:
- `src/utils/workspace.test.ts`
- `src/utils/workspaceSelection.test.ts`
- `src/utils/exportFiles.test.ts`

Run all existing unit tests via `tsx`:

```bash
npx --yes tsx --test src/utils/workspace.test.ts src/utils/workspaceSelection.test.ts src/utils/exportFiles.test.ts
```

> Note: `package.json` does not yet define an `npm test` script (tracked under Milestone 6 in `ROADMAP.md`).

---

## 5. Handoff Completion Checklist

Before concluding any task:
- [ ] Only files within the authorized handoff scope were modified or created.
- [ ] All relevant `src/utils/*.test.ts` tests pass (add/update tests for any changed pure logic).
- [ ] `npm run lint` (`tsc --noEmit`) passes with 0 errors.
- [ ] `npm run build` (`vite build`) succeeds cleanly.
- [ ] Report a clear diff summary of modified/created files.
