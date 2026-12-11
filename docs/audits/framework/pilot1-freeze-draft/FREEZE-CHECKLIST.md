# Pilot 1 freeze checklist for the Owner

This lists what must exist before run `PAGEWORKS-PILOT1-200` can be frozen and executed. Items marked **Owner** cannot be
produced or signed by an agent. This file records no authority; it is not a freeze, a scope approval or a run authorization.

| # | Item | Who | State |
| --- | --- | --- | --- |
| 1 | Row inputs: every selected row has exact fixture inputs and its context fields | Claude (binding batches) | In progress, see the unbound-row count in `scope-and-readiness.json` |
| 2 | Role change: Inspector Claude, independent Reviewer the Repository Owner, Approver the Owner (principal IDs in this draft) | Owner confirmed on #200 (2026-12-11); merge of this change needs the Owner | Drafted in the PR that adds this file |
| 3 | Independent authority receipt for each of the three roles (the all-zero placeholders in `roles` must be replaced with real, independently obtained references) | **Owner** | Pending |
| 4 | Independent capability receipt for each role | **Owner** with Claude supplying a capability demonstration | Pending |
| 5 | Independent trust anchor and accessible resolver material for `--mode freeze` (`--root`, `--resolver`, `--trust`, `--trust-sha256`) | **Owner** | Pending |
| 6 | Acceptance of the draft companion harnesses and probes (download helper and the capability probes in the `pilot1-*-inputs` folders) | **Owner** | Pending |
| 7 | Exact scope digest and the Owner's freeze attestation over the final Plan and Ledger bytes | **Owner** | Pending; cannot be drafted for the Owner |
| 8 | Evidence handling: private Drive folder, synthetic data, owner-only, no sharing links, retention per ADR 0026 | Owner decided on #200; folder creation and use need the Owner's go | Not created |
| 9 | Run authorization naming the run, the build and the toolchain (#168 execution needs separate authorization) | **Owner** | Pending |
| 10 | Pinned toolchain: Node 22.24.0 and tsx 4.23.15 in the recipes versus the Node in the execution environment | Claude to reconcile, Owner to accept | Open |

Nothing here is frozen, executed or uploaded.
