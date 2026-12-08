# Reusable inspection framework — Pageworks pilot planning (0.1.0-pilot)

**Status:** planning draft, not a normative standard, not an inspection or approved execution plan. Governed by [ADR 0024](../../adr/0024-reusable-inspection-framework-pilots.md), [#158](https://github.com/Irvantri-Standards/standards-pageworks/issues/158), G03 v1.0.0 and TPL-G03-01. D1 is complete (#161/#165). D2–D6 remain pilot decisions, not upstream requirements.

## Design and file map

Three run artifacts only: (1) plan with inline fixture catalog, (2) unified JSON Coverage & Execution Ledger including evidence references, (3) existing ten-section TPL-G03-01 report. Living definitions are not a fourth per-run artifact. Freeze definitions, portable inventory records (Git path/blob or artifact/version reference), criterion references and fixture pins into the ledger, not just links to moving files. Detailed fixture catalog stays in the Plan; store only its reference/digest and immutable fixture pins in the ledger. Mandatory flags are proposed from high coverage criticality and must be confirmed by Approver, not inferred from G03. Publish a generated human-readable projection, not a competing editable record.

| File | Purpose |
| --- | --- |
| coverage-definitions.json | Pinned living planning inventory, stable IDs, group and fixture seeds, proposed criterion-specific cases |
| ledger.schema.json | Draft 2020-12 core + typed contexts, definitions/run shapes, conditional disposition fields |
| plan-template.md | Required run planning fields and kickoff gates, inline fixture catalog |
| view-spec.md | Reproducible human-readable projection, metrics and semantic validation |
| evidence-storage-study.md | D6 comparative study; no backend selected |
| example-pageworks-ledger.json | Draft, targeted, Pending-only illustrative snapshot |
| example-publication-ledger.json | Pending-only non-repository shape demonstration; not PUB-05 pilot |
| validation-notes.md | Authoring validation results and remaining validation gaps |

## Planning pins and drift

Pageworks `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d`; Standards Design `3d81f13b4d2ac60dfa33bbda03c21d05d6a3ea5b`. Reconciled issue seeds f27c1e3 and 7509f6a: Pageworks AGENTS, ADR index/0024, report and E2E changed; no application source changes in that comparison. Standards Design changed PUB-04, REC-A03-001, REC-G03-001, AGENTS, index, README and build_readme.py; compare exact normative versions before each freeze. G01 pinned file states v2.1.0 whereas Pageworks AGENTS declares v2.0.0; resolve actual applicable version with Owner before execution, no governance edits under #158. The source trees were not truncated. At the original main planning pin, 217 tracked blobs had inventory entries (170 candidate in scope, 47 proposed exclusions). FR-167-02 reconciliation against reviewed PR head `ade2da6cc4023339b1a9478b062e9361d533692f` accounts for all 226 paths: 170 candidate in scope, 56 proposed exclusions, including the nine new framework planning files. The nine carry `observedRef` and historical blob SHA from the reviewed head; their product-execution exclusion is proposed, not approved. The other 217 retain base-pin blobs, verified identical outside the framework directory. Do not recursively embed current self-containing definition hashes; at kickoff reconcile the actual subject commit and freeze exact immutable references outside the living definitions file. Report inventory counts and approved exclusions against that actual tree. 270 definition rows (197 need expansion, 73 case seeds), 25 groups, 27 prior finding mappings, T1–T6. This is inventory bookkeeping, **not execution coverage**. Module paths alone are insufficient to establish coverage of every reachable control or exported symbol. Cases with combined states/dimensions must split before freeze. The [independent review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7534920675) demonstrated full standard schema validation and exact-preview capability dry run at ade2da6; no granular rendered-state inventory refinement was performed. #158 still needs that refinement, and a repeat standard validator run against the revised schema. High-risk excluded files need explicit Approver approval or reinclusion. Do not treat an excluded path as N/A without determining criterion applicability. Protection flags are planning flags; ARCHITECTURE §5/DESIGN §5/CODEOWNERS control actual scope, including symbol-level protected areas (ThemeIcon/print CSS/ParentLockup); no authorization is granted.

## Lifecycle

1. Select targeted or comprehensive scope; define exact independent criteria and applicability, inventory/fixture drift, proportional sampling and high-risk omissions. Map every applicable item/state/criterion or explicit approved exclusion. Never reuse retired IDs; assign instance IDs for split contexts and keep parent links.
2. Demonstrate capabilities and resolve source/build match. Assign Inspector, independent Reviewer and Owner Approver, agree pilot assurance thresholds, review exclusions. Freeze immutable plan and ledger inputs with actual refs and fixture digests. Block freeze if scope or applicability unresolved.
3. Execute only isolated synthetic fixtures. Record actual method, expected/actual, evidence and disposition; failures link findings, Blocked records owner/retry. Report outside-scope observations separately or explicitly widen and re-run (G03 §5.3.4).
4. Independently review ledger, evidence and closure, derive G03 report release recommendation from findings; assurance is separate. No finding closure by producer; do not waive or approve release through this pilot.
5. Finalize immutable snapshot, evidence digest manifest/retrieval checks, report and reviewer/Approver references. A correction creates new revision linked to previous immutable digest, never silently changes history. Record maintenance effort and portability friction for Design #107; no upstream changes until both pilots and separate governance decision.

## Scope completion gate

Planning artifacts do not claim every reachable element/state mapped yet. Perform source/symbol and actual rendered discovery in a separately scoped capability dry run; refine definitions here only as authorized, without recording measured inspection results. Use actual runtime inventory to confirm supported browser policy, all statuses/layouts, per-host bindings, exact preflight rule IDs, output variants, no unsupported criteria. The separate execution issue remains blocked until this planning gate and capability/threshold review are complete. #158 closes only when acceptance criteria are satisfied; no automatic closure based on draft PR.
