# Planning validation notes

2026-12-09 WITA. Authoring host ChatGPT (Codex / Work / Web) (Web). Validated generated JSON objects against the authored schema's keyword subset using an ephemeral in-memory evaluator (type/required/properties/additionalProperties/items/enum/const/pattern/minimum/minLength/minItems/uniqueItems/ref/oneOf/allOf/if/then/not); **not** an independent full Draft 2020-12 validator and no executable code committed. Standard-validator check and detailed inventory refinement remain required before closing planning.

- Definitions, example Pageworks ledger and portable publication ledger: structural validation passed.
- All inventory IDs/row IDs unique, in-scope rows linked, row inventory/group/fixture refs present. 217 tracked blobs accounted for, 270 planned definition rows, 197 explicitly require expansion, 73 named case seeds; no executed results.
- 27 prior finding refs and T1–T6 mapped; scope, exclusion approval, detailed rendered element/symbol and per-criterion expansion still need review. Planning pin discrepancy G01 identified. No fresh browser, PDF or npm checks executed here. CI only assesses repository, not this JSON schema unless later explicitly scoped.

| Fixture vector (hypothetical mutation, not a real run) | Expected | Actual |
| --- | --- | --- |
| Pending example | valid | valid |
| Pass without execution/evidence | invalid | invalid |
| Fail without finding link | invalid | invalid |
| Blocked without prerequisite | invalid | invalid |
| N/A without rationale | invalid | invalid |
| High criticality N/A without review | invalid | invalid |
| Blocked with owner/prerequisite/retry | valid | valid |
| N/A with reviewer | valid | valid |
| Wrong context fields | invalid | invalid |
| Finalized without attestation | invalid | invalid |
| Revision without previous revision link | invalid | invalid |

Next validator acceptance: run a standard Draft 2020-12 validator (e.g. already-installed trusted platform tool; no dependency changes), validate exact file bytes, add positive hypothetical Pass/Fail vectors with mandatory execution and evidence and rejection of missing evidence, invalid digests, context mismatch, invalid finalized revision. Keep fabricated examples clearly marked and outside executed ledger. Record command, validator version and output on PR. Test actual semantic checks from view-spec; a structurally valid record is not proof of executed inspection.

## Snapshot refinement

Added mandatory flag (proposed), portable frozen inventory, fixture pins, and approval plus digests at freeze. Revalidated the three exact generated JSON objects in the same ephemeral evaluator. The following additional mutations were tested; positive Pass/Fail cases below are fictional shape-only vectors, not recorded inspection results and not persisted as executed ledgers.

| Vector | Expected | Actual |
| --- | --- | --- |
| Hypothetical Pass shape with execution and evidence | valid | valid |
| Hypothetical Fail shape with finding/issue and evidence | valid | valid |
| Fail lacks finding ID | invalid | invalid |
| Pass has invalid hash | invalid | invalid |
| Frozen without digest or approval | invalid | invalid |
| Missing frozen inventory | invalid | invalid |
| Missing fixture-pin array | invalid | invalid |
