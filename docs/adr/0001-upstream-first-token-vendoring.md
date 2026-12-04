# 0001. Upstream-First Design Token Vendoring (`REC-A04-031`)

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decision:** Keep `haryirfantri/irvantri-standards` (`Standards Design/02_Assets/AST-D01-02_Design-Tokens.css`) as the single source of truth; sync into `src/styles/irvantri-tokens.css` only via `npm run sync:tokens` and check drift automatically in `.github/workflows/token-drift.yml`.
- **Rationale:** Prevents visual/contrast drift across Light, Irvantri, and Dark modes without requiring private registry auth during Cloudflare Workers Builds.
- **Consequence:** Never hand-edit `src/styles/irvantri-tokens.css`; author upstream token changes in `irvantri-standards` first.
