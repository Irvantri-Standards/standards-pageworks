# 0012. Allow `window.open`

- **Status:** Accepted
- **Date:** 2026-12-05
- **Amends:** [0004](0004-strict-ts-static-gate-pure-utils.md)
- **Decision:** Drop the ban on `window.open`. The bans on `window.alert` and `window.confirm` stay; use `ConfirmDialog` and inline notices instead.
- **Rationale:** The ban had no recorded reason. `window.alert` and `window.confirm` are blocking native dialogs that bypass the themed, accessible `ConfirmDialog`; `window.open` is not a dialog, and nothing in the repo explained why it was grouped with them. Under the v2 standard ([0011](0011-adopt-development-standard-v2.md)) a rule with no reason is either justified or removed; the Owner chose to remove it.
- **Consequence:** `scripts/check-static.mjs` no longer flags `window.open`, and `AGENTS.md` §3 and the repo skills no longer list it. Code that opens a new window should still pass `noopener` so the new page cannot reach back into the app.
