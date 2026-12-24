# 0047. Show the reply screen with every reply to the Owner

- **Status:** Superseded by 0048
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main` by the Repository Owner, or on the Owner's authorization under [0020](0020-agents-merge-on-authorization.md) as amended by 0044.
- **Amends:** [0043](0043-adopt-g01-v440-proactive-interactive-ui.md), which pairs a visual or interactive view only when helpful. It also replaces the later `AGENTS.md` wording that left short answers without the `standards-mcp` screen.
- **Decision:**
  1. When `standards-mcp` is connected, an agent calls `standards_agent_response` once for every reply to the Repository Owner in chat, including short answers and confirmations.
  2. A short answer uses only the fields it needs.
  3. When the tool is unavailable or fails, the agent writes the complete text. Where `standards-mcp` is not available, `0043` still governs other native interactive views.
- **Owner instructions:** `Claude (Code / Web)` session, 2026-12-24: "And the MCP should be call every time." and "Standardised it".
- **Rationale:** The Owner wants the screen every time. A fixed rule also removes the agent's judgement about which replies are short.
- **Consequence:** `AGENTS.md` §2 and both blocks in `.agents/platform-instructions.md` change; re-paste the blocks after merge. Single delivery ([0045](0045-adopt-single-delivery.md)) is unchanged, GitHub text stays complete, and no screen or button is an Owner Authorization (`H02 §5.8`). No automated check enforces the call. To undo, supersede this record and restore the earlier wording.
- **Upstream:** `G01 v7.0.0 §5.5.10` released the same rule on 2026-12-24 ([Standards Design #363](https://github.com/Irvantri-Standards/standards-design/pull/363), `REC-A04-100`). This record adopts only that rule; the target `G01` version stays `v4.6.0`.
- **Tracking:** [Pageworks #338](https://github.com/Irvantri-Standards/standards-pageworks/issues/338)
