# 0014. Committed Wrangler config and PR Previews

- **Status:** Accepted, amended by 0052
- **Date:** 2026-12-05
- **Decision:** Deploy from a committed `wrangler.jsonc` (Worker name, fixed `compatibility_date`, observability on, `dist/` served as a single-page app) and turn on Worker Previews with an empty `previews` block, so every PR branch gets its own Preview built by Cloudflare Workers Builds.
- **Rationale:** With no Wrangler config in the repo, `wrangler deploy` auto-configured the project on every production build: it generated a config with a `compatibility_date` near the build date, installed `@cloudflare/vite-plugin`, reconfigured Vite for that build and ran the build twice. None of that was reviewed or versioned. The same gap made every PR preview build fail (`wrangler preview` requires a `previews` block, #52). The app is a static SPA with no bindings, variables or secrets, so Previews need no separate settings and touch no production data.
- **Consequence:**
  - Change deploy settings, including the `compatibility_date`, only through a reviewed PR to `wrangler.jsonc` (an R2 path in CODEOWNERS).
  - Preview URLs are public by default. The repository is already public and Previews hold no data; protect them with Cloudflare Access if that changes.
  - Workers Builds still runs `npx wrangler`, which takes the newest Wrangler. Pinning it (build command or `devDependencies`) is a separate decision.
