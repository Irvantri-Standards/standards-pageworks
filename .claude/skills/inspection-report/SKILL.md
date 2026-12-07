---
name: inspection-report
description: >-
  Conduct, update, and close Standards Pageworks periodic or event-driven
  inspections under G03 (v1.0.0) and TPL-G03-01, keeping AGENTS.md cadence,
  the 10-class UI defect taxonomy, Protected-Area Authorization, and
  T1-T6 automation checks aligned.
---

# Standards Pageworks Inspection Report (`G03 v1.0.0`)

Use this workflow when running a periodic (`annually`) or event-driven product inspection, updating an existing report's Closure Log (`§9`), or recording remediation progress in `docs/audits/`.

## 1. Five-Activity Routing (`G03 §5.1`)

Confirm the activity before authoring:
- **Inspection (`G03`)** — judgment-bearing, periodic or event-driven quality assessment against published criteria -> report in `docs/audits/YYYY-MM-DD-<scope>-inspection-report.md`.
- **Audit (`A04`)** — formal compliance/waiver verification across the standards library.
- **Review (`G01`)** — pull-request or architecture design review.
- **Verification (`H01`)** — deterministic CI checks (`npm run check`, `scripts/e2e/verify-pageworks.mjs`).
- **Gate (`A04 §5.1.5` / `H01 §5.1` / `G02 §5.4`)** — mandatory release/deploy checkpoint.

## 2. Report Structure, Roles & Protected Areas

1. **Template & naming:** Use `TPL-G03-01` from `standards-design` (`YAML` frontmatter + fixed Sections `1`–`10`). Carry `activity: Inspection` in frontmatter and Section 1 metadata, not in directory names (`G03 §5.8.3`).
2. **Roles (`G03 §5.7`):** Name `Inspector`, `Inspection Reviewer`, and `Approver` (always the Repository Owner). An agent may act as `Inspector`, `Inspection Reviewer` (if independent), or `Author`, never `Approver`.
3. **Protected / Finalized Areas (`G03 §5.7.4`):** Any finding touching `ARCHITECTURE.md` §5 or `DESIGN.md` §5 requires written **Protected-Area Authorization** from the Repository Owner recorded on the finding/issue before remediation edits begin (distinct from `H02 §5.8` Owner Authorization for Restricted Actions).
4. **Closure (`G03 §5.7.5`):** Findings move to `Closed` only with objective criterion + measurement evidence (`G03 §5.6.4`) confirmed by an independent `Inspection Reviewer` or `Approver`.

## 3. Criteria, Taxonomy & Priority Mapping

- **Criteria catalog:** Pin versions as `[CODE] (vMAJOR.MINOR.ERRATA) §[Clause]` (`A02 §5.7.2`): `A04 (v1.3.0)`, `B02`–`E05`, `G01`–`G03`, `H01`–`H02`, `WCAG 2.2 AA` (noting `1.4.10` 2D sheet/scroll exceptions vs. `D02` zero-overflow rules), `DESIGN.md`, `ARCHITECTURE.md`, and `GLOSSARY.md`.
- **10-class UI defect taxonomy (`ARCHITECTURE.md` §6):** `Layout & Alignment Parity`, `Clipping & Overflow`, `Control Sizing & Touch Targets`, `Broken CSS & Token Resolution`, `Accessibility & Focus`, `Nomenclature & Terminology`, `Typography & Monospace Boundary`, `Dead Code & Drift`, `Performance & Build`, `Security & Supply Chain`.
- **Severity vs. Priority (`G03 §5.5.6`):** `A04` owns `Severity` (`Critical`, `Major`, `Minor` for `Non-Conformity`; `—` for `Observation`). `G03` assigns `Priority` (`Blocking`, `Required`, `Advisory`).
- **Tiered recording (`G03 §5.5.8`):** Record all 18 fields in `§5.1` for every `Blocking` finding, `Required` finding, and `Non-Conformity`; summarize `Advisory` `Observation` findings in `§5.2`'s compact table. Derive `Release / promotion recommendation` strictly from `G03 §5.11.4` (`Blocked` / `Proceed with conditions` / `Proceed`).

## 4. Automation Convergence & Verification

- **PR-blocking gates (`G03 §5.10`, `H01 §5.6.1`):** Convert deterministic findings into `verify` ([`scripts/check-static.mjs`](../../../scripts/check-static.mjs)) or `e2e` ([`scripts/e2e/verify-pageworks.mjs`](../../../scripts/e2e/verify-pageworks.mjs)) assertions (`T1`–`T6`, shrinking baselines in `scripts/baselines/grid-spacing.json`, `scripts/baselines/theme-contrast.json`, `scripts/baselines/retired-nomenclature.json`). Never rely on scheduled jobs for regression blocking.
- **Manual spot checks (`H01 §5.8.1`):** Record keyboard and screen-reader verification on every UI remediation PR (`G01 §5.5` one concern per PR).
- **Local checks & cadence sync:** Run `npm run check` and `node scripts/e2e/verify-pageworks.mjs` before opening or updating a report PR. When issuing a new periodic baseline inspection, update [`AGENTS.md`](../../../AGENTS.md) and coordinate the `standards-design/tools/product-inspections.json` manifest update (`G03 §5.2.3`).
