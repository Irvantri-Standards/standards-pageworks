# 0005. Scoped Print DOM Invariant & Lazy-Loaded Heavy Modules

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decision:** Keep `#print-export-root` as a direct child of `.pw-print-shell` (verified in Playwright `@media print` E2E via `pdf-lib` dimension checks) and keep `DocumentEditor`, `PresentationEditor`, and `src/utils/pdfFinish.ts` (`pdf-lib`) dynamically imported.
- **Rationale:** `@media print` hides `.pw-print-shell > :not(#print-export-root)` to prevent editor chrome leakage, and dynamic imports keep the initial Workspace Home bundle under 500 kB.
- **Consequence:** Never wrap `#print-export-root` in an extra container div or add static imports of the editors or `pdfFinish.ts`.
