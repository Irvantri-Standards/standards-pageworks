# 0013. Mirror repo skills into `.claude/skills/` instead of a symlink

- **Status:** Accepted
- **Date:** 2026-12-05
- **Amends:** [0011](0011-adopt-development-standard-v2.md) (the `.claude/skills` link it left under review)
- **Decision:** `.agents/skills/` stays the single place to edit repo skills (Antigravity reads it). `.claude/skills/` becomes a real directory holding an exact copy for Claude Code, written by `npm run sync:skills` (`scripts/sync-skills.mjs`). `scripts/check-static.mjs` fails if any file is missing, extra or different (line endings ignored).
- **Rationale:** The Git symlink from ADR 0003 checks out as a 17-byte text file on Windows when `core.symlinks` is false, which is the default without Developer Mode or admin rights. Claude Code on the Owner's Windows machine therefore saw no repo skills (#44). Enabling symlinks needs rights the Owner doesn't have, and a copy works on every platform and in every checkout.
- **Consequence:** Skills exist twice in the repository. Never edit `.claude/skills/` directly; edit `.agents/skills/` and run `npm run sync:skills` in the same PR, or CI fails with that instruction.
