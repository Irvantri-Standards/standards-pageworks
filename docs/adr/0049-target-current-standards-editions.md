# 0049. Target G01 v8.0.0, G02 v2.0.1, G03 v1.3.0, H01 v3.0.0 and H02 v3.1.0

- **Status:** Accepted, amended by [0056](0056-adopt-h02-v410.md) and [0057](0057-target-g01-v810.md)
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main` by the Repository Owner, or on the Owner's authorization under [0020](0020-agents-merge-on-authorization.md) as amended by 0044.
- **Amends:** the target editions in [0019](0019-adopt-series-g-h-v2.md) (`G02`, `H01`), [0042](0042-adopt-g03-v120-platform-neutral-execution.md) (`G03`), [0044](0044-adopt-g01-v460-h02-v300-owner-approval.md) (`G01`, `H02`) and [0048](0048-adopt-g01-v800-mobile-first-responses.md) (`G01` held at `v4.6.0`). Their other provisions stand.
- **Upstream:** Standards Design commit `3b139602bc7803a298740833e1b254ba05e54a0f`, Library Index `v2.8.14`: [`G01`](https://github.com/Irvantri-Standards/standards-design/blob/3b139602bc7803a298740833e1b254ba05e54a0f/01_Standards/G_Processes-and-Delivery/G01_Change-Workflow-and-Roles.md), [`G02`](https://github.com/Irvantri-Standards/standards-design/blob/3b139602bc7803a298740833e1b254ba05e54a0f/01_Standards/G_Processes-and-Delivery/G02_Release-Deploy-and-Rollback.md), [`G03`](https://github.com/Irvantri-Standards/standards-design/blob/3b139602bc7803a298740833e1b254ba05e54a0f/01_Standards/G_Processes-and-Delivery/G03_Inspection-Audit-and-Review.md), [`H01`](https://github.com/Irvantri-Standards/standards-design/blob/3b139602bc7803a298740833e1b254ba05e54a0f/01_Standards/H_Quality-Security-and-Integrity/H01_Verification-Gates-and-CI.md) and [`H02`](https://github.com/Irvantri-Standards/standards-design/blob/3b139602bc7803a298740833e1b254ba05e54a0f/01_Standards/H_Quality-Security-and-Integrity/H02_Agent-Access-and-Supply-Chain-Security.md).
- **Decision:** Target these editions. This is a target, not a claim of conformance.
  1. **`G01 v8.0.0`:** Adopt platform-neutral implementation (`§5.12`). The response rules (`§5.5.10`) are already in force under 0048.
  2. **`G02 v2.0.1`:** An erratum. No rule changes here.
  3. **`G03 v1.3.0`:** Use `TPL-G03-01` (`G03 (v1.3)`) for new reports. The Plan and Ledger method (`§5.12`) is optional and is not adopted. Existing reports need no conversion.
  4. **`H01 v3.0.0`:** Adopt neutrality verification (`§5.10`). The file-size report from `v2.1.0` already runs in `file-maintainability.yml`.
  5. **`H02 v3.1.0`:** It rewords the check `H02-C1`. No rule changes here.
- **Open gaps:**
  1. The neutrality check runs report-only, as a job separate from `verify`. `H01 §5.10.2` says a report-only result is not a conformance pass.
  2. `H01 §5.10` requires enforcing mode inside the Verify Check from `2027-03-05`. The trust source it needs, which a pull request cannot edit, is a [design in Standards Design](https://github.com/Irvantri-Standards/standards-design/blob/3b139602bc7803a298740833e1b254ba05e54a0f/08_Tools/platform-neutrality/tier-a2-invocation-verifier.md) and is not deployed. Before that date the Owner decides whether to deploy it, approve a waiver under `A04 §5.4` or change the date upstream.
  3. The findings the pilot reports here are tracked in [#351](https://github.com/Irvantri-Standards/standards-pageworks/issues/351).
- **Rationale:** Naming the current editions keeps one rule set in view. Naming the gaps beside them keeps the profile truthful.
- **Consequence:** The `AGENTS.md` Conformance row changes from "conformed to" to "targeted" and states the gap, and §7 cites the neutrality profile. `ARCHITECTURE.md` §6, both copies of the `inspection-report` skill and `scripts/check-static.mjs` move to the new editions. No workflow, check mode, ruleset or product code changes. To undo, supersede this record and restore the earlier editions.
- **Tracking:** [Pageworks #350](https://github.com/Irvantri-Standards/standards-pageworks/issues/350)
