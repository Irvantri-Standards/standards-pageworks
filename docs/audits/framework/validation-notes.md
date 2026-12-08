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

## Independent review of previous revision and FR-167-02/04 correction

[Independent review at ade2da6](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7534920675): Python jsonschema 4.26.0 Draft202012Validator.check_schema and exact three JSON files passed; conditional vectors checked. Review also reports exact-preview Chromium 159.0.8154.6 / Node 24.22.2 E2E and synthetic PDF capability, not docs-only CI browser execution; Bun and supported-browser policy remain unresolved. This evidence is for ade2da6 only.

Inventory at that reviewed head: nontruncated 226 blobs, 217 base entries matched exact blob hashes, nine framework files explicitly mapped as proposed out-of-product exclusions with historical observedRef (170 candidate in scope, 56 proposed exclusions). Row/inventory reciprocal links and counts checked in-memory. No new case rows or execution results; FR-167-01 remains open. At kickoff verify actual current source/criteria and immutable inventory references, not historical self-hashes.

Revised schema requires verified/access-capable evidence for executed results, actual build pair for build-dependent execution, repository-backed UI/build-dependent freeze pins, nonempty fixture pins, active definitions, non-example freeze and no execution/results on unexecuted states. Standard validator on current exact bytes still needs independent re-run. The following 26 hypothetical vectors were evaluated with the ephemeral authored-keyword evaluator (including anyOf, contains and maxItems); not a full metaschema/compliance validator. All fabricated evidence/approvals in these in-memory vectors are shape-only and never written as run records. Both committed ledgers remain draft Pending-only.

| Vector | Expected | Actual |
| --- | --- | --- |
| Draft Pageworks example | valid | valid |
| Draft portable publication example | valid | valid |
| Frozen repository UI, valid build and fixtures | valid | valid |
| Frozen repository UI missing build pair | invalid | invalid |
| Frozen UI missing build even if flags false | invalid | invalid |
| Frozen UI with SHA but no URL | invalid | invalid |
| Frozen deployment-only technical row missing build | invalid | invalid |
| Frozen portable publication no UI/build required | valid | valid |
| Frozen portable publication empty fixture pins | invalid | invalid |
| Frozen exampleOnly true | invalid | invalid |
| Frozen retired row | invalid | invalid |
| Valid hypothetical Pass, verified evidence | valid | valid |
| Valid hypothetical Fail, verified evidence | valid | valid |
| Pass unverified evidence | invalid | invalid |
| Fail unavailable evidence | invalid | invalid |
| Immutable commit evidence valid full SHA | valid | valid |
| Immutable commit evidence missing SHA | invalid | invalid |
| Pending with execution only | invalid | invalid |
| Blocked with execution only | invalid | invalid |
| N/A with execution only | invalid | invalid |
| Valid blocked without execution | valid | valid |
| Executed UI missing actual build pair | invalid | invalid |
| Executed with blocker | invalid | invalid |
| Draft with finalization attestation | invalid | invalid |
| Finalized without attestation | invalid | invalid |
| Correction missing previous revision | invalid | invalid |

Re-review FR-167-02 and FR-167-04 using full standard validator and actual inventory reconciliation. Remaining FR-167-01 granular mapping, FR-167-03 governance, FR-167-05 separate semantic implementation, FR-167-06 empirical storage study and FR-167-07 Owner exclusions are not closed by this change.
