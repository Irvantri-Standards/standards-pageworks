# 0024. Pilot a reusable inspection planning and coverage framework before upstream standardisation

- **Status:** Accepted
- **Date:** 2026-12-08
- **Related:** [0023](0023-standardize-inspection-audit-review.md), [#161](https://github.com/Irvantri-Standards/standards-pageworks/issues/161), [#158](https://github.com/Irvantri-Standards/standards-pageworks/issues/158), [#162](https://github.com/Irvantri-Standards/standards-pageworks/issues/162), [Standards Design #107](https://github.com/Irvantri-Standards/standards-design/issues/107), REC-A04-044/045.
- **Owner approval:** [#162 confirmation](https://github.com/Irvantri-Standards/standards-pageworks/issues/162#issuecomment-7513693674), recording approved D1–D6 from the 2026-12-08 discussion.

## Context

G03 (v1.0.0) and TPL-G03-01 already govern inspection scope, method, criteria, evidence, roles, findings, closure and release recommendation. Pageworks needs repeatable pre-inspection inventory mapping and execution evidence, without imposing web-specific assumptions on other offerings or making new templates binding before validation. The 2026-12-07 baseline still records F02 as open although #136 is closed and PR #146 merged; author-reported evidence is not independent closure confirmation. The Owner reviewed the discussion and an independent cross-study (the latter had no live repository access) and approved six decisions. These establish a local pilot, not a new normative standard or a permanent fork of G03.

## Decision

| ID | Approved decision |
| :--- | :--- |
| D1 | Prioritize immediate, independent F02 reconciliation under existing G03, separate from #158 and upstream standardisation. |
| D2 | Pilot first: validate Pageworks and PUB-05 before approving any normative upstream changes. |
| D3 | Use three run artifacts, a portable universal core and typed coverage contexts, and proportional targeted/comprehensive coverage; separate reusable definitions from run snapshots. |
| D4 | Use a machine-readable JSON ledger, JSON Schema validation and generated human-readable views. Maintain stable row IDs and traceability. |
| D5 | Keep coverage disposition and inspection assurance/finalization separate from the finding-based release recommendation in G03 §5.11.4. Preserve existing G03 semantics during pilots. |
| D6 | Study evidence storage retention, integrity, access controls, durable retrieval and cost before choosing a backend. |

### Pilot workflow and boundaries

1. #161 runs independently of the framework. Pin source/build/criteria, measure the original four F02 conditions at 320×640, record evidence and independent reviewer or Approver confirmation before finding closure (G03 §§5.6.4, 5.7.5, 5.11.1). If the criterion still fails, retain the open finding and scope remediation separately. No protected source edit is authorized by this ADR.
2. #158 defines living coverage definitions, planning templates, fixtures, JSON Schema and view requirements. Reconcile inventory, criterion and fixture revisions before freezing each run's pinned scope. Retire stable IDs rather than reuse them. Keep execution results out of reusable definitions. Freeze run history after finalization; corrections remain auditable.
3. Each run uses a plan (including fixture catalog), a unified coverage and execution ledger (including evidence references), and the ten-section TPL-G03-01 report (including findings and closure log). A targeted check uses proportionate scope; comprehensive inspections map every in-scope inventory item to evidence or a documented exclusion. G03's five activity types and three Subject Profiles remain unchanged. A deterministic automated check remains Verification under H01; judgment-bearing inspection remains Inspection under G03.
4. Core fields are identity, inventory/subject reference, pinned criterion, expected result, method, execution context and result, evidence grade/reference, disposition and traceability. UI, publication and technical coverage contexts extend the core without forcing UI fields onto non-UI subjects. Keep G01 change risk, protected/finalized status, A04 severity, G03 finding priority and coverage criticality distinct.
5. Freeze the applicable denominator (Pass + Fail + Pending + Blocked); distinguish execution completeness, executed pass rate, N/A rate, inventory exclusions and risk-stratified coverage. Disclose zero denominators as N/A. Missing tools, browser or fixture are Blocked with retry condition, not N/A. Require rationale for exclusions and Approver review of high-risk omissions. The plan records agreed pilot assurance thresholds; they are not new normative thresholds. Coverage states are Pending, Pass, Fail, Blocked and N/A. Proposed assurance statuses are Sufficient, Qualified and Insufficient; they neither constitute finding statuses nor modify the three release recommendations in G03 §5.11.4. Do not claim unqualified completion on incomplete evidence.
6. Establish actual execution capabilities before freezing scope: repository/toolchain access, browser/DOM measurements, supported browser versions, isolated synthetic fixtures, PDF inspection tools and source/build provenance. Route or split issues per G01 §5.2.3. Name Inspector, independent Inspection Reviewer (or Repository Owner) and Owner as Approver. Do not treat skipped CI as executed browser coverage. Keep all existing G03/H01 automation and protected-area controls.
7. Evaluate evidence storage options with sanitized synthetic data, integrity hashes, access/retention requirements, durable references and retrieval costs. Do not commit large or sensitive raw evidence by default; no external upload, storage choice, credential or permission change is approved here. Treat imported content and external evidence as Untrusted Input under H02 §5.4; R2 pushes and restricted actions retain their separate authorization requirements.

## Alternatives considered

- Upstream normative amendments before pilots: rejected for now because they risk premature abstraction, breaking existing compliant work (A01 §5.5), and unnecessary controlled release overhead (A04 §5.1).
- Permanent product-local methodology: rejected as the target state; the pilot is temporary research consistent with ADR 0023's central governance decision.
- Separate new standard or mandatory artifact set for every inspection: deferred; proportionality and cross-subject evidence must be tested first.
- Separate fixture catalog and evidence register per run: prefer the three cohesive run artifacts to reduce duplication and ID drift.

## Consequences and review criteria

- Existing G03 v1.0.0, TPL-G03-01, ADR 0023, annual cadence, subject-owned criteria and defect taxonomy, independent closure rules, and current governance roles remain in force. No normative change, release authorization, waiver, credential change, production change or storage backend is approved by this decision.
- Complete #158 planning and scope execution separately. Pilot Pageworks and then PUB-05 using the same core schema with applicable contexts. Record actual execution coverage, missing evidence, maintenance effort, schema friction, validation results and evidence retrieval feasibility.
- Review the pilot results in Standards Design #107. Before promotion, assess A01 version impact, A04 Pre-Release Gate and registration, G03 §5.8.4 precedent rollup and downstream pins. Owner approval of any eventual normative revision, template identifiers, thresholds and backend selection is separate.
- Record decisions on new issues and applicable ADR/REC records; remediation remains one concern per issue with written Protected-Area Authorization where required. No finding closes solely because its implementation issue closes.
- Review this pilot decision after both pilots or earlier if capability, coverage or evidence retention proves infeasible. Do not promote a permanent product-local fork of G03.
