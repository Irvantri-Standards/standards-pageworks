# 0015. Manual rollback, automatic regression issue

- **Status:** Accepted
- **Date:** 2026-12-05
- **Decision:** Rolling production back to an earlier Cloudflare Worker version is a manual step the Owner takes, following `docs/rollback.md`. Automation stops at reporting: when the live smoke test fails on `main`, the workflow opens (or comments on) an issue labelled `regression` that links the failed run and the runbook.
- **Rationale:** Automatic rollback would need a Cloudflare API token stored as a GitHub secret, which reverses [ADR 0002](0002-build-info-deploy-gate.md)'s zero-secret deploy gate and widens what a compromised workflow could do. A Cloudflare rollback takes seconds from the dashboard or `wrangler rollback`, and the app has no server-side data that a delayed rollback would put at risk. The gap that mattered was that a failed smoke test only turned a job red, with no record or instructions.
- **Consequence:** A broken deploy stays live until the Owner acts on the `regression` issue. Until the revert PR merges, `main` and production differ, so nothing else may merge in that window (runbook step 1). Revisit this ADR if the app gains server-side state or the Owner wants rollback without manual steps.
