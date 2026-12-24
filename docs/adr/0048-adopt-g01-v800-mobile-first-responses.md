# 0048. Adopt G01 v8.0.0 §5.5.10: complete mobile-first Agent Responses

- **Status:** Accepted, amended by 0049
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main` by the Repository Owner, or on the Owner's authorization under [0020](0020-agents-merge-on-authorization.md) as amended by 0044.
- **Supersedes:** [0045](0045-adopt-single-delivery.md) (single delivery) and [0047](0047-reply-screen-every-reply.md) (a screen with every reply).
- **Amends:** in [0029](0029-adopt-g01-v23-agent-response-form.md), the fixed field order of a reply; in [0043](0043-adopt-g01-v440-proactive-interactive-ui.md), the duty to pair a native view proactively. Their other provisions stand, and their text is unchanged.
- **Upstream:** [`G01 v8.0.0 §5.5.10` and `G01-C5`](https://github.com/Irvantri-Standards/standards-design/blob/cfaaeb355b62a53e2ae762006ddbb046fc03ffcb/01_Standards/G_Processes-and-Delivery/G01_Change-Workflow-and-Roles.md), [`TPL-G01-08`](https://github.com/Irvantri-Standards/standards-design/blob/cfaaeb355b62a53e2ae762006ddbb046fc03ffcb/03_Templates/TPL-G01-08_Agent-Response.md), [decision `REC-A04-103`](https://github.com/Irvantri-Standards/standards-design/blob/cfaaeb355b62a53e2ae762006ddbb046fc03ffcb/05_Records/REC-A04-103_Mobile-First-Agent-Responses-Decision.md) and [gate `REC-A04-104`](https://github.com/Irvantri-Standards/standards-design/blob/cfaaeb355b62a53e2ae762006ddbb046fc03ffcb/05_Records/REC-A04-104_G01-v800-Mobile-Responses-Pre-Release-Gate.md), Standards Design `register-v2.8.10`, commit `cfaaeb355b62a53e2ae762006ddbb046fc03ffcb`.
- **Decision:** Adopt only the response provisions of that release. The repository's `G01` target stays `v4.6.0`; it claims no conformance with `v5.0.0` to `v8.0.0`.
  1. Every Agent Response is complete in mobile-first Markdown, in self-contained GFM on GitHub, or in plain text in a terminal.
  2. The agent chooses, combines or creates the structure and any visual. Explicit Owner presentation instructions win within their scope, the most specific first, then the most recent.
  3. Native views are optional. No reply depends on a tool, a renderer or a host trial.
  4. Presentation never changes scope, removes required evidence or fields, or grants an Owner Authorization (`H02 §5.8`).
- **Rationale:** A host can omit a view, change its wrapping or lose its controls. A short message that points to the view then loses the evidence for a decision.
- **Consequence:** `AGENTS.md` §2 and both blocks in `.agents/platform-instructions.md` change, and the Single delivery entry in `AGENTS.md` §7 is removed. `scripts/check-static.mjs` requires the complete-text rule in all three places and fails if a mandatory screen, single delivery or proactive pairing returns. The Owner re-pastes the two blocks after merge.
- **Fallback:** The `standards-mcp` service stays available until the checks in [Standards Design #370](https://github.com/Irvantri-Standards/standards-design/issues/370) finish. To undo, supersede this record and restore the earlier wording.
- **Tracking:** [Pageworks #343](https://github.com/Irvantri-Standards/standards-pageworks/issues/343) and [Standards Design #370](https://github.com/Irvantri-Standards/standards-design/issues/370)
