# 0011. Adopt the Multi-Platform AI-Assisted Development Standard v2

- **Status:** Superseded by [0018](0018-adopt-series-g-h-standards.md)
- **Date:** 2026-12-05
- **Supersedes:** [0003](0003-single-playbook-shims-symlinked-skills.md)
- **Decision:** GitHub holds all shared state across Antigravity, Claude, Gemini and Google AI Studio:
  - **Backlog:** GitHub Issues, one concern per issue, filed from the Task template with a risk class (`risk:R0`/`R1`/`R2`).
  - **Work in flight:** one branch and one PR per issue (`Closes #N`). An agent that stops mid-task leaves a handoff note (state, verified, not done, next, gotchas) as a comment on the PR, or on the issue if there is no PR yet.
  - **Decisions:** one ADR per file in `docs/adr/`, each with a status (`Proposed`, `Accepted`, `Superseded by NNNN`), listed in `docs/adr/README.md`.
  - **Current state:** read from GitHub (`git log`, open PRs and issues), never from a hand-maintained file. `HANDOFF.md` and `DECISIONS.md` are retired.
  - **Enforcement:** the repository is public so a ruleset can protect `main`: pull request required, `verify` check required on an up-to-date branch, squash merge only, no force pushes or deletion, no bypass. `.github/CODEOWNERS` marks high-risk (R2) paths.
  - **Carried over from 0003:** `AGENTS.md` stays the single rule file and `CLAUDE.md` / `GEMINI.md` stay `@AGENTS.md` shims. The copied AI Studio instruction (#42) and the `.claude/skills` symlink (#44) are under review.
- **Rationale:** `HANDOFF.md` could not be correct by construction: a PR cannot know the SHA its own squash-merge will create, so `main` was always one commit ahead of what it recorded. 4 of ~20 PRs (#21, #22, #32, #39) existed only to refresh it, and every code PR was nudged to edit the same file. The backlog of "Handoffs A–E" lived outside GitHub. `DECISIONS.md` had no way to supersede an entry. On a private repo under GitHub Free, branch protection was unavailable, so CI was advisory.
- **Consequence:** Agents start from `AGENTS.md`, the issue they work on, and the ADRs it links. Making the repository public exposes source, history, issues and Actions logs; the history was scanned for secrets before the switch (none found; all commit emails are noreply addresses), and secret scanning with push protection is on. Reviews are not required yet because agents and the Owner share one GitHub account (#49).
