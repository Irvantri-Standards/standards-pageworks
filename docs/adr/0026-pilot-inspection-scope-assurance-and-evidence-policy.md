# 0026. Pilot inspection scope, assurance and evidence policy

- **Status:** Accepted, amended by [0027](0027-self-re-review-default-upstream-activation.md) and [0046](0046-end-drive-evidence-trial.md)
- **Date:** 2026-12-09
- **Supplements:** [0024](0024-reusable-inspection-framework-pilots.md); preserves [0023](0023-standardize-inspection-audit-review.md) and [0025](0025-adopt-g01-v21-canonical-platform-naming.md).
- **Owner approval:** [E1–E8 policy decision in #173](https://github.com/Irvantri-Standards/standards-pageworks/issues/173#issuecomment-7536213124); [scoped R2 implementation confirmation in #174](https://github.com/Irvantri-Standards/standards-pageworks/issues/174#issuecomment-7536245833), 2026-12-09T00:46:45Z (08:46:45 WITA).
- **Related:** #158 / PR #167, #168, #171, #172; [Standards Design #107](https://github.com/Irvantri-Standards/standards-design/issues/107).

## Context

ADR 0024 established two research pilots before any upstream standardisation. The Owner approved the eight policies below to resolve methodology choices, not to approve particular inspection rows, exclusions, browser support claims, evidence backend, execution or release. At the Stage 3 handoff, PR #167 reported 3,416 definitions, including 3,047 active candidates, zero needing expansion and 369 retired parents; independent acceptance and exact subject reconciliation remain outstanding. Workstream D's day-0 synthetic trial reported five of five exact-byte retrievals in the same Owner session; independent retrieval, actual available quota, retention and cleanup remain unverified.

## Decision

### E1 — Scope

Use a comprehensive initial Pageworks product inspection, with justified bounded methods and contexts; use proportionate targeted inspections for subsequent changes, risk-relevant regressions and closure. Account for every applicable independently judged in-scope case through a mapping or an individually approved exclusion; consolidate equivalent contexts only with rationale, not indiscriminate Cartesian expansion. Retain G03 activity and Subject Profiles. Include applicable read-only workflow/criteria, CI, security, build, storage/import and protected/finalized-area checks. No implicit enterprise-wide governance scope or out-of-scope conformity claim. Agree final inventory, rows, fixtures, scope and capabilities after independent planning review.

### E2 — Mandatory coverage and applicability

Assign mandatory cases where needed for applicable Approved SHALL requirements or critical local criteria, release/finding-closure evidence, T1–T6 and high-consequence security, data integrity, accessibility, export and protected-area invariants. Review case-specific flags and rationale against criteria; neither R2 change risk nor high coverage criticality automatically determines mandatory status. Require actual Pass or Fail with adequate evidence for all applicable mandatory cases. Fail is an executed outcome, not necessarily inadequate assurance. Missing capability is Blocked, never N/A. Review N/A rationale before freeze or through an approved revision afterward. Inventory exclusions are separate from N/A dispositions.

### E3 — Assurance and finalization

| Assessment | Pilot rule |
| --- | --- |
| Sufficient | All applicable cases executed (100% completeness) with relevant retrievable evidence, including mandatory and high-criticality cases; reviewed applicability and exclusions, verified subject/build/fixture identity, independent review and valid finalization approval. |
| Qualified | All applicable mandatory and high-criticality cases executed with sufficient evidence and verified integrity/authorization prerequisites; only specific nonmandatory normal/low gaps with impact, owner/retry and explicit Owner acceptance. Delimit claims and justify representativeness against the Plan. No arbitrary percentage threshold. |
| Insufficient | Any applicable mandatory/high-criticality gap, unresolved scope/identity, missing required evidence, unmet role/review/approval requirement, or unaccepted/material remaining gap. Report limitations without declaring Sufficient or Qualified. |

Assurance does not grant finalization authority. If schema, integrity or authorization gates fail, do not finalize. Let P/F/B/U/N be Pass/Fail/Blocked/Pending/N/A counts, R their total, A=P+F+B+U. Freeze applicability; completeness=(P+F)/A, executed pass rate=P/(P+F), unverified=(B+U)/A, N/A rate=N/R. Show raw counts and risk/mandatory strata; zero denominators are N/A. Do not use pass rate as an assurance threshold or infer release from it. G03 §5.11.4 release recommendation remains finding-derived. Reviewers and Approver assess adequacy and delimit claims; these labels do not waive normative criteria.

### E4 — Exclusions

No blanket approval of proposed exclusions. At final scope reconciliation identify each path/criterion, reason, reference-only versus excluded status, current immutable subject, protected/finalized flags and alternative applicable checks. Historical records and planning research can be evaluated through their own governance/planning checks rather than duplicate product execution; retain applicable runtime, branding, documentation truthfulness, rollback readiness, workflow/template, security and skill-mirror invariants. Require individual review and Owner approval of high-risk omissions; reinclude unsupported exclusions. Change risk alone is not applicability. Current historical counts are not approved scope.

### E5 — Browser and execution coverage

Begin with demonstrated Chromium, exact browser/OS/tool versions, reviewed baseline viewports and 359/360, 479/480, 1023/1024 boundaries, themes, layouts, statuses, interaction methods and output variants. Exercise actual keyboard interaction, relevant accessibility measurements, native 200% text scaling and screen-reader checks where applicable; label CSS/root-font proxies separately. Add Firefox/WebKit or OS/device contexts where supported/claimed or required by criterion risk. Chromium-first is not permanent product support or certification. Approve exact supported/applicable contexts and capability proof before freeze. Missing required capability is Blocked. No additional payment for testing.

### E6 — Evidence classification and custody

Public-sanitized evidence: small objective measurements, provenance and non-sensitive summaries in GitHub. Restricted evidence: sanitized synthetic binaries with exact-byte SHA-256, immutable-reference identity (including actual file/revision where applicable) and independently verified access. Google Drive in the existing subscription is the leading candidate, not an adopted backend; retain Owner-only default until separately authorized access and feasibility checks. Prohibit real user/production data, credentials, secret-bearing URLs, private unsanitized screenshots/logs and unreviewed raw content during pilots. Record derivative hashes and source relationship privately; collect only necessary material. Never overwrite finalized evidence; create new identities with correction links. Public records use opaque evidence IDs, not private archive locators or bearer URLs. Restricted resolution references belong in authorized Plan/Ledger material or supporting receipts, not a fourth authoritative run artifact. Independent review uses existing authorized identity or Owner-mediated verified retrieval with actual role and byte verification recorded; never share credentials or mislabel same-author retrieval as independent. Any new upload or permission change requires separate scope. Zero additional expenditure; no new paid service.

### E7 — Retention and deletion

Preserve GitHub authoritative records in repository history. Retain required underlying sanitized evidence until the latest of:

- 15 months from finalization;
- 90 days after the next applicable accepted periodic review;
- 90 days after related finding, waiver or appeal closure.

For targeted runs without an applicable periodic review, use the 15-month minimum and open-finding rule. Preserve open/required evidence, review annually, no silent purging. Delete redundant temporary staging only after verified archival, reviewer access and no outstanding need, preferably within seven days; never delete sole required evidence. Actions logs/artifacts are transient; archive the necessary verified sanitized subset before expiry only when authorized. Retain synthetic trial corpus through day 7/30/90 checkpoints, then Owner-approved cleanup; short trial does not prove annual durability. Confirm quota before execution, record deletion/retention limits and exceptions, preserve confidentiality and zero additional spend. Where required evidence cannot be retained, record Blocked or insufficient assurance as applicable, not weakened requirements. Pilot-only policy, not general corporate retention policy.

### E8 — Roles and authority

Name Inspector, independent Inspection Reviewer (or Repository Owner), and Owner Approver at freeze; distinguish actual role identity from shared GitHub identity. Require actual capability proof and independent objective evidence review. Preserve G03 §§5.7.4–5.7.5 and 5.11.1, existing protected-area authorization, waiver, release and restricted-action controls under G01/H02; no agent grants Owner approval. Execution #168 requires separate authorization after #158 acceptance, #171 verified tooling or Owner-approved equivalent, approved evidence handling and exact scope pins.

## Rationale

Criterion-driven coverage and separate evidence assurance support reliable inspection without conflating execution with conformity or inventing a pass-rate release gate. Individual exclusions and independent review preserve traceability. The retention rule spans the annual cadence plus review and closure follow-up. Existing resources and restricted evidence handling meet the Owner's zero-incremental-cost constraint without assuming provider durability or weakening access controls.

## Consequence

This supplements ADR 0024 on merge. Retain its D1–D6, three authoritative artifacts (Plan with inline fixtures, unified Ledger, TPL-G03-01 Report), portable core and typed contexts, immutable history and separate G03 release recommendation. No change to normative standards, cadence, credentials, repository protections, backend selection, spending, permission/upload authorization, or execution/merge authority. Reconcile final definitions, individual exclusions, mandatory and build flags, actual scope and roles under #158/#167; bind exact approved Plan and freeze inputs to #171 validation, test evidence feasibility under #172, and keep #168 blocked pending all prerequisites and separate execution authorization. Review both Pageworks and PUB-05 pilot outcomes under Design #107 before separate upstream promotion or backend selection.
