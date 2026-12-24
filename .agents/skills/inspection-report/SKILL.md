---
name: inspection-report
description: >-
  Conduct, update, and close Standards Pageworks periodic or event-driven
  inspections under G03 (v1.3.0) and TPL-G03-01 (G03 v1.3), keeping AGENTS.md
  cadence, platform-neutral batch attribution, opaque restricted-evidence
  handles, the 10-class UI defect taxonomy, Protected-Area Authorization, and
  T1-T6 automation checks aligned.
---

# Standards Pageworks Inspection Report (`G03 v1.3.0`)

Use this workflow when running a periodic (`annually`) or event-driven product inspection, updating an existing report's Closure Log (`§9`), or recording remediation progress in `docs/audits/`.

## 1. Five-Activity Routing (`G03 §5.1`)

Confirm the activity before authoring:
- **Inspection (`G03`)** — judgment-bearing, periodic or event-driven quality assessment against published criteria -> report in `docs/audits/YYYY-MM-DD-<scope>-inspection-report.md`.
- **Audit (`A04`)** — formal compliance/waiver verification across the standards library.
- **Review (`G01`)** — pull-request or architecture design review.
- **Verification (`H01`)** — deterministic CI checks (`npm run check`, `scripts/e2e/verify-pageworks.mjs`).
- **Gate (`A04 §5.1.5` / `H01 §5.1` / `G02 §5.4`)** — mandatory release/deploy checkpoint.

## 2. Report Structure, Roles, Attribution & Evidence (`G03 §5.3`, `§5.6`–`§5.8`)

1. **Template & naming:** Use `TPL-G03-01` (`G03 (v1.3)`, backward-compatible with `v1.0` reports) from `standards-design` (`YAML` frontmatter + fixed Sections `1`–`10`). Pageworks has not adopted the optional Plan and Ledger method (`G03 §5.12`, `ADR 0049`); omit its template fields and `G03-C14`. Carry `activity: Inspection` in frontmatter and Section 1 metadata, not in directory names (`G03 §5.8.3`).
2. **Roles & platform-neutral execution (`G03 §5.7`, `ADR 0042`):** Name `Inspector`, `Inspection Reviewer`, and `Approver` (always the Repository Owner). An agent may act as `Inspector`, `Inspection Reviewer` (if independent), or `Author`, never `Approver`. Authorized runs SHOULD define eligibility by required operations (`G01 §5.2.1`–`§5.2.3`) and pinned preconditions rather than locking to one platform unless restricted by the Approver (`§5.7.7`); per-batch preflights verify technical readiness only (`G01 §5.2.21`). Self-re-review (`§5.7.6`) is the default; automated execution (`scripts/inspection-exec/run.mjs`) emits unaccepted raw manifests (`accepted: false`, `dispositions: null`).
3. **Per-batch attribution (`G03 §5.3.5`, `G03-C13`):** For multi-platform or delegated `CI` batches, disclose in each batch record and Section 2 (`Method`): canonical platform name (`G01 §5.2.5`), execution mode (`EXEC:local` or `EXEC:delegated` with CI run ID, attempt, and exact subject commit SHA), verified runtime/tool/browser versions, and OS/architecture/browser-channel deltas from the frozen baseline.
4. **Opaque off-repository / restricted evidence (`G03 §5.6.5`, `G01 §5.5.11`):** Reference evidence stored outside tracked public files solely through an opaque handle carrying raw-byte `SHA-256` digest, byte length, media type, classification (`public-sanitized` or `restricted`), and plain-language access requirement. Never place private storage folder/object IDs, personal emails, bearer/presigned URLs, or credentials in tracked public files, reports, or public CI logs (`H02 §5.3.2`). Public CI workflows MUST fail closed on `restricted` executors; transfer `restricted` bytes only through Owner-mediated handoff or an explicitly authorized private-store workflow.
5. **Protected / Finalized Areas (`G03 §5.7.4`):** Any finding touching `ARCHITECTURE.md` §5 or `DESIGN.md` §5 requires written **Protected-Area Authorization** from the Repository Owner recorded on the finding/issue before remediation edits begin (distinct from `H02 §5.8` Owner Authorization for Restricted Actions).
6. **Per-finding closure independence (`G03 §5.7.5`, `§5.7.7`):** Findings move to `Closed` only with objective criterion + measurement evidence (`G03 §5.6.4`) confirmed by an independent `Inspection Reviewer` or `Approver`. Track independence per finding and per remediation PR: the canonical platform that authored a finding's fix PR SHALL NOT act as the sole `§5.7.5` closure confirmer for that finding.

## 3. Criteria, Taxonomy & Priority Mapping

- **Criteria catalog:** Pin versions as `[CODE] (vMAJOR.MINOR.ERRATA) §[Clause]` (`A02 §5.7.2`): `A04 (v1.3.0)`, `B02`–`E05`, `G01`–`G03`, `H01`–`H02`, `WCAG 2.2 AA` (noting `1.4.10` 2D sheet/scroll exceptions vs. `D02` zero-overflow rules), `DESIGN.md`, `ARCHITECTURE.md`, and `GLOSSARY.md`.
- **10-class UI defect taxonomy (`ARCHITECTURE.md` §6):** `Layout & Alignment Parity`, `Clipping & Overflow`, `Control Sizing & Touch Targets`, `Broken CSS & Token Resolution`, `Accessibility & Focus`, `Nomenclature & Terminology`, `Typography & Monospace Boundary`, `Dead Code & Drift`, `Performance & Build`, `Security & Supply Chain`.
- **Severity vs. Priority (`G03 §5.5.6`):** `A04` owns `Severity` (`Critical`, `Major`, `Minor` for `Non-Conformity`; `—` for `Observation`). `G03` assigns `Priority` (`Blocking`, `Required`, `Advisory`).
- **Tiered recording (`G03 §5.5.8`):** Record all 18 fields in `§5.1` for every `Blocking` finding, `Required` finding, and `Non-Conformity`; summarize `Advisory` `Observation` findings in `§5.2`'s compact table. Derive `Release / promotion recommendation` strictly from `G03 §5.11.4` (`Blocked` / `Proceed with conditions` / `Proceed`).

## 4. Automation Convergence & Verification

- **PR-blocking gates (`G03 §5.10`, `H01 §5.6.1`):** Convert deterministic findings into `verify` ([`scripts/check-static.mjs`](../../../scripts/check-static.mjs)) or `e2e` ([`scripts/e2e/verify-pageworks.mjs`](../../../scripts/e2e/verify-pageworks.mjs)) assertions (`T1`–`T6`, shrinking baselines in `scripts/baselines/grid-spacing.json`, `scripts/baselines/theme-contrast.json`, `scripts/baselines/retired-nomenclature.json`). Never rely on scheduled jobs for regression blocking.
- **Manual spot checks (`H01 §5.8.1`):** Record keyboard and screen-reader verification on every UI remediation PR (`G01 §5.5` one concern per PR).
- **Local checks & cadence sync:** Run `npm run check` and `node scripts/e2e/verify-pageworks.mjs` before opening or updating a report PR. When issuing a new periodic baseline inspection, update [`AGENTS.md`](../../../AGENTS.md) and coordinate the `standards-design/08_Tools/product-inspections.json` manifest update (`G03 §5.2.3`).
