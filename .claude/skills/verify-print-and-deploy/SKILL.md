---
name: verify-print-and-deploy
description: >-
  Verify scoped @media print PDF geometry (Digital A4, Press 3mm bleed, 16:9),
  ISO 32000-1 pdfFinish post-processing, and Cloudflare Workers live deployment
  readiness via build-info.json SHA polling and build diagnostics.
---

# Verify Print Output & Cloudflare Live Deployment

Use this workflow when modifying `@media print` CSS, `DocumentExportPanel.tsx`, `PresentationExportPanel.tsx`, `src/utils/exportFiles.ts`, `src/utils/pdfFinish.ts`, or when verifying a post-merge production deployment.

## 1. Verify Print DOM & Lazy-Load Invariants

Before running browser checks, confirm:
- `#print-export-root` remains a **direct child** of `.pw-print-shell` (rendered in `DocumentExportPanel.tsx` and `PresentationExportPanel.tsx`), because `@media print` hides `.pw-print-shell > :not(#print-export-root)`.
- `src/utils/pdfFinish.ts` (`pdf-lib`) stays dynamically imported only on Step 2 finishing.
- Run `npm run check` to verify `pdfFinish.test.ts`, `exportFiles.test.ts`, static checks, and `dist/build-info.json` generation.

## 2. Verify `@media print` PDF Geometry Locally or in CI

`scripts/e2e/verify-pageworks.mjs` renders real Chromium PDFs (`preferCSSPageSize: true`) and validates exact page counts and dimensions via `pdf-lib`:
- **Digital A4**: `~595.3 × 841.9 pt` (`@page { size: A4 portrait; margin: 0; }`)
- **Commercial Press A4 (3 mm bleed and crop marks)**: `~652.0 × 898.6 pt` (`@page { size: 230mm 317mm; margin: 0; }`)
- **16:9 Presentation**: `~720.0 × 405.0 pt` (`@page { size: 960px 540px; margin: 0; }`)

On PRs, `.github/workflows/e2e.yml` runs this automatically against `vite preview`.

## 3. Post-Merge Live Verification (Cloudflare Deploy-Ready Gate)

Cloudflare Workers Builds (`bun run build` → `npx wrangler deploy`) typically takes **1–2 minutes** after merging to `main`. **Never** run a live smoke test before verifying `build-info.json` serves the merged commit SHA:

1. **Automated (preferred)**: Watch `.github/workflows/live-smoke.yml` on `main`. It polls `https://standards-pageworks.haryirfantri.workers.dev/build-info.json` every 5s (up to 300s) until `sha` matches `${{ github.sha }}`, then runs the full Playwright + `axe-core` + `@media print` suite.
2. **Local CLI**:
   ```bash
   npm run smoke:live -- --wait-for-sha $(git rev-parse HEAD)
   ```
3. **If the Cloudflare deployment stalls or fails**: find the build for the merged commit, its outcome, and whether `bun install --frozen-lockfile`, the build or `wrangler deploy` failed. Use whichever route you have:
   - **GitHub:** open the **Workers Builds** check on the merged commit and follow its link to the build log.
   - **Cloudflare dashboard:** Workers & Pages → `standards-pageworks` → **Deployments**.
   - **Informative example (sessions with the Cloudflare MCP server):** `GET /accounts/{accountId}/builds/workers/{external_script_id}/builds?per_page=3`, then compare `status`, `build_outcome` and `build_trigger_metadata.commit_hash`.

   Without access to any of these, report the deployment as not verified, with the commit and the last `sha` that `build-info.json` served, and hand it off. Never report it as live.
