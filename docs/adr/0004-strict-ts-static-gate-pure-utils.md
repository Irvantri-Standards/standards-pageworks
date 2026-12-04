# 0004. Strict TypeScript, Deterministic Static Gate & Pure `src/utils/` Separation

- **Status:** Accepted (amended by [0012](0012-allow-window-open.md): `window.open` is allowed)
- **Date:** 2026-12-03
- **Decision:** Enable `"strict": true` in `tsconfig.json`, enforce UI/bundle invariants (`focus-visible:outline`, Heroicons-only, no `window.alert`/`confirm`/`open`, lazy-load boundaries, `< 500 kB` JS chunks, `metadata.json` hygiene) via `scripts/check-static.mjs`, and keep domain logic unit-testable in `src/utils/*.test.ts`.
- **Rationale:** Catches browser-built AI Studio drift and regressions deterministically in ~20s CI before merge.
- **Consequence:** All PRs (including Google AI Studio syncs) must target a feature branch → PR and pass `npm run check` (`CI` + `Browser E2E verification`) before merging to `main`.
