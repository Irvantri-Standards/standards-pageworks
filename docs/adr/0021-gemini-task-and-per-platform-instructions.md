# 0021. Gemini Task replaces Gemini Web; per-platform instructions for chat platforms

- **Status:** Accepted
- **Date:** 2026-12-06
- **Decision:** The Gemini platform-table row describes Gemini Task (Linux sandbox + GitHub MCP), with `GH`, `EXEC`, and `WEB`, and no `PATCH` or `PREVIEW`; it replaces Gemini Web. Gemini Task may implement issues whose scope stays outside the R2 paths in `.github/CODEOWNERS`, and does not change R2 paths. It may merge on an Owner Authorization under [ADR 0020](0020-agents-merge-on-authorization.md). Google AI Studio and Gemini Task each get their own chat-platform instruction in `AGENTS.md` §7, both based on `TPL-G01-07` v2.0.
- **Rationale:** Capability tests on 2026-12-06, checked on GitHub, found these differences:
  - **Gemini Task:** opened and closed draft PR #101 (`GH`); ran `npm run check` to 158/158 and all static checks after installing Node 22 in its sandbox (`EXEC`); fetched `/build-info.json` read-only (`WEB`); read `AGENTS.md` by cloning the repository.
  - **Gemini Web:** had no shell and could not read `AGENTS.md`, so Gemini Task does everything it did and more.
  - **Why no `PATCH` for Gemini Task:** it edits line by line in its sandbox, but changes reach GitHub only through whole-file writes; re-typing a whole R2 file (`AGENTS.md`, workflows, `package.json`, `bun.lock`) is where a silently dropped line would do most harm. It also can't run the pinned `bun`, so it installs with `npm`, and its local check may not match CI's dependency versions exactly.
  - **Google AI Studio:** has `PATCH` and `PREVIEW` but no git access, so the single shared instruction told it to open PRs it cannot open. That instruction was also missing three `TPL-G01-07` v2.0 lines.
- **Consequence:**
  - Gemini Task PRs list every removed line (`G01 §5.2.4`) and state that the local check used `npm`. CI's Required Checks are the evidence for its PRs.
  - Issues that touch R2 paths go to Claude or Antigravity.
  - AI Studio's work reaches GitHub only through the Owner's sync from its UI, followed by `ai-studio-pr-handoff` on a `GH` platform.
  - The Owner re-pastes the matching §7 block into each platform after that section changes.
  - Revisit if Gemini Task gains line-level pushes or a working pinned `bun`, or if a Gemini Task PR drops a line unnoticed.
