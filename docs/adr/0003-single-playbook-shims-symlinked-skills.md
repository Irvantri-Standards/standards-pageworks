# 0003. Single Canonical Playbook (`AGENTS.md`) + Thin Platform Shims & Symlinked Repo Skills

- **Status:** Superseded by [0011](0011-adopt-development-standard-v2.md)
- **Date:** 2026-12-03
- **Decision:** Keep all rules in `AGENTS.md`, point `CLAUDE.md` and `GEMINI.md` to `@AGENTS.md`, provide a copy-pasteable Google AI Studio System Instruction in `AGENTS.md §7`, and store the 4 Pageworks-specific skills once in `.agents/skills/` with `.claude/skills` symlinked to `../.agents/skills`.
- **Rationale:** Eliminates rule drift across 4 development platforms while avoiding copying unrelated Stitch/`shadcn-ui` skills from `irvantri-standards`.
- **Consequence:** Edit only `AGENTS.md` for rule changes and `.agents/skills/*/SKILL.md` for skill changes; enforced by `scripts/check-static.mjs`.
