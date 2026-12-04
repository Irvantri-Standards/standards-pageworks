# 0002. Zero-Secret Cloudflare Deploy-Ready Gate via `dist/build-info.json`

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decision:** Emit `dist/build-info.json` (`sha`, `shortSha`, `branch`, `builtAt`) via `scripts/write-build-info.mjs` chained onto `npm run build` / `bun run build`, and have `.github/workflows/live-smoke.yml` poll `<live-url>/build-info.json` until it matches `${{ github.sha }}` before running Playwright.
- **Rationale:** Cloudflare Workers Builds takes ~1–2 minutes after a merge to `main`. Polling a build-baked manifest verifies the live edge actually serves the exact commit SHA with zero Cloudflare API tokens stored in GitHub Secrets, while leaving protected `vite.config.ts` untouched.
- **Consequence:** Keep `node scripts/write-build-info.mjs` in `package.json`'s `build` script; in agent sessions with Cloudflare MCP, use the Workers Builds API only as a diagnostic fallback when a deploy stalls or fails.
