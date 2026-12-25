# 0044. Adopt G01 v4.6.0 and H02 v3.0.0: Owner approval by Risk Class

- **Status:** Accepted, amended by 0049 and 0056
- **Date:** 2026-12-22
- **Effective date:** When the PR introducing this record is squash-merged into `main` under the rules in force before it.
- **Amends:** [0019](0019-adopt-series-g-h-v2.md), `H02` edition; [0020](0020-agents-merge-on-authorization.md), how a merge is authorized; [0043](0043-adopt-g01-v440-proactive-interactive-ui.md), `G01` edition
- **Decision:** Conform to `G01 v4.6.0` and `H02 v3.0.0` as released at Standards Design `register-v2.8.4`.
  1. **R2 confirmation (`H02 §5.4.5`, `§5.4.7`–`§5.4.8`):** The Repository Owner writes it. Asked to post it, an agent first warns that the work is `R2`, names the item, shows the change and the risk, and asks. It posts only on a further instruction in the same session chat, and quotes both.
  2. **R2 merge (`H02 §5.8.7`):** The same two steps apply, even where the first instruction names the PR.
  3. **R0 and R1 (`H02 §5.4.6`, `§5.8.6`):** An agent may post a delegated comment, labelled as relayed, and an authorization may name the issue.
  4. **Review (`G01 §5.3.6`):** A statement implying the R2 review is done records it; a merge instruction does so only after the agent showed the change.
  5. **Size cap (`G01 §5.8.1`, `§5.8.9`):** `AGENTS.md` stays within 150 lines and 24,000 characters, checked by `scripts/check-static.mjs`.
  6. **Instruction blocks:** The `TPL-G01-07` blocks move to `.agents/platform-instructions.md`, a standalone entry under an R2 path. The Gemini (Task) block gains the R2 merge warning. The intro's list of adoption records gives way to a link to the ADR index.
- **Rationale:** The Owner works from a phone and chose to let an agent act on `R2` work after a warning and a second instruction. Moving the blocks meets the size cap without dropping a rule.
- **Consequence:** Under the single-identity model only the agent's record shows that the warning and second instruction happened. `G02`, `G03` and `H01` editions are unchanged. To undo, supersede this record.
