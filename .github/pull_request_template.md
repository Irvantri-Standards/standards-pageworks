## Summary
<!-- What changed, which views/utils/standards are affected, and why? -->

## Verification checklist (`AGENTS.md §5`)
- [ ] Only files within the authorized handoff scope were modified or created
- [ ] `npm run lint` (`tsc --noEmit`) passes with 0 errors
- [ ] `npm test` (`tsx --test src/utils/*.test.ts`) passes with all unit tests green
- [ ] `npm run build` (`vite build`) succeeds cleanly (main chunk `< 500 kB`)
- [ ] `npm run check:static -- --check-dist` passes (zero duplicate JSX `className`, 100% `focus-visible:outline` button coverage, Heroicons-only icons, no `window.alert`/`confirm`/`open`, lazy-load invariants intact)
- [ ] If `package.json` dependencies changed, `bun.lock` was regenerated (`npx --yes bun install`) and committed (`package-lock.json` remains untracked)
- [ ] If `irvantri-standards` tokens changed, `src/styles/irvantri-tokens.css` was synced via `npm run sync:tokens` (never hand-edited)
- [ ] `HANDOFF.md` refreshed with current state / next steps (and `DECISIONS.md` updated if a durable architectural trade-off was made)

## Post-merge
- [ ] For code/UI changes, verify targeted live smoke test on `https://standards-pageworks.haryirfantri.workers.dev/` after Cloudflare deploy
