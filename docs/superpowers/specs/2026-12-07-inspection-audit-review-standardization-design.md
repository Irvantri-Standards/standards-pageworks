# Inspection, Audit & Review Standardization — Design

**Date:** 2026-12-07  
**Status:** Implemented across Phase 3 (`G03 v1.0.0` promotion wave, `A04 v1.3.0`, `REC-A04-045`, and `REC-G03-001` staged in `standards-design` working tree for PR/Owner approval) — decisions recorded in `REC-A04-044` and ADR `0023`  
**Scope:** Shared quality-assessment vocabulary (`G03 §5.1`) and cross-product `Inspection` method (`G03 §5.2`–`§5.11`) across Irvantri Standards products, deliverables, and library items; Draft Pilot 1 `standards-pageworks` (User Interface (`UI`)) and Draft Pilot 2 `PUB-05` (non-UI)

---

## 1. Intent & Why

Irvantri Standards operates controlled repositories with substantial quality machinery in each, and more offerings are expected to follow. The problem is not missing checks—it is that the machinery in each repository speaks a different language, writes its results to a different place, and leaves no trace of itself in the others.

The 2026-12-07 website-wide inspection of Standards Pageworks is the trigger. It is a thorough, evidence-backed report: 4 viewports, 3 themes, 40 files in scope, and 11 `P0`/`P1` defects confirmed against live measurement. It is also, as a cross-product governance artifact, incomplete in respects that would recur in subsequent offerings—it invents a priority scale without an `A04` mapping, omits the fields that make a finding trackable, names no roles, declares no cadence, and lacks a library rollup rule. The same gaps will appear in the next offering's first inspection unless the method is established first.

This design standardizes the **method**, not the criteria. `B`–`E`, `H`, and subject-local specifications remain the criteria; `A04` remains the authority for non-conformity severity, remediation Service Level Agreements (`SLA`s), waivers, and library audits; `H01` remains the authority for automated continuous integration (`CI`) gates. What is standardized is how quality-assessment activities are classified and routed (`§5.1`), and how an **Inspection** is scoped, evidenced, recorded, handed off, automated, and closed (`§5.2`–`§5.11`).

**Home and scope:** A new normative standard `G03` in **Standards Design**, Series G (Processes & Delivery). `G03` is cross-product and covers software products, formal documents, compiled publications, assets, Application Programming Interfaces (`API`s), services, workflows, and library items across three Subject Profiles; `standards-pageworks` serves only as Draft Pilot 1 (UI), alongside Draft Pilot 2 on `PUB-05` (non-UI) before `v1.0.0` approval.

---

## 2. Current State — How Quality Assessment Is Actually Done Today

### 2.1 Activity inventory

| Activity | Where it lives today | Governed by | Recorded as | Gap |
| :--- | :--- | :--- | :--- | :--- |
| Automated verification of the standards library | `standards-design/tools/library_checks.py` (15 checks), `standards-design/.github/workflows/library-checks.yml` | `H01 (v2.0.0) §5.4`–`§5.5` | CI run + `REC-A04` gate record | No shared vocabulary linking library checks and product checks |
| Consistency audit of the library | Manual, scheduled and event-driven | `A04 (v1.2.1) §5.1.2`–`§5.1.3` | `REC-A04-[001–999]` in `05_Records/` | `A04` audits library and products, but lacks a cross-product `Inspection` method |
| Pre-Release Gate | `standards-design/.agents/skills/standards-release-gate` | `A04 (v1.2.1) §5.1.5` | `REC-A04` gate record | No standardized product-side pre-release inspection method |
| Governance calendar watch | `standards-design/tools/governance_watch.py`, monthly cron | `A01 (v3.0.0) §5.6`, `A04 (v1.2.1) §5.1.2` | `governance-reminder` issue | Products have no declared inspection cadence or manifest entry |
| Static policy gate (product) | `standards-pageworks/scripts/check-static.mjs` | `AGENTS.md §3` project rules | CI `verify` | Denylist-based `[tailwind-invalid]`; no token-aware resolution check |
| Browser and accessibility gate (product) | `standards-pageworks/scripts/e2e/verify-pageworks.mjs` (axe-core, theme sweep, overflow, focus) | `H01 (v2.0.0) §5.5.3` | CI `e2e` | Single viewport, fixture-only; no `320 px` compact sweep or dialog focus trap check |
| Live smoke and regression | `.github/workflows/live-smoke.yml`, `scripts/report-regression.sh` | `G02 (v2.0.0) §5.1.4` | `regression` issue | — |
| Decision capture (product) | `standards-pageworks/docs/adr/` | `G01 (v2.0.0) §5.7.3` | ADR file + index | — |
| **Manual UI/UX inspection (product)** | **`standards-pageworks/docs/audits/`** | **none** | **one unnumbered Markdown report** | **No vocabulary, no A04 mapping, no roles, no cadence, no library rollup trace** |

### 2.2 The seven divergences

**D-1 — Four severity vocabularies.** `A04 (v1.2.1) §5.2.1` defines `Critical` / `Major` / `Minor` with binding remediation `SLA`s. The 2026-12-07 Pageworks report defines `P0` / `P1` / `P2` / `P3` with no objective criteria and no window. `G01 (v2.0.0) §5.3` adds `risk:R0`–`R2`, which measures *change* risk rather than defect severity. `H01` adds pass/fail gates. Nothing maps these to each other, and nothing prevents the next offering from inventing a fifth scale.

**D-2 — No shared inspection finding schema.** `A04 (v1.2.1) §5.2.2` mandates seven fields for non-conformities: `Finding ID`, `Affected Item`, `Violated Clause / Check ID`, `Severity`, `Assigned Owner`, `Due Date`, `Status`. The Pageworks report uses `F-01`–`F-11` with `P0`–`P3` and records Location, Observed behavior, Standard reference, and Recommended fix—but no Assigned Owner, no Due Date, and no Status. Findings cannot be tracked to closure.

**D-3 — Evidence without Method per finding.** `A04 (v1.2.1) §5.1.6` requires each measurable result to state **Result**, **Method**, and **Subject**, and rules that agreement between two documents is not evidence. The Pageworks report records strong measured values (`paddingLeft: 0px`, `x = -12 px`, `48.6 px` footer), but Method appears once in the document header rather than per finding.

**D-4 — No cross-product rollup rule.** While `A04 §2.1` covers product conformance checks, the library holds no rule specifying when a product inspection stays in the product repository versus when a baseline, waiver, or standard-changing finding rolls up to `05_Records/` and `Library-Index.md` §7. `REC-A04-043` cites a Pageworks UI review as its trigger without a shared registration convention.

**D-5 — No roles, and no authorization path.** `A04 (v1.2.1) §5.4` defines a nine-field waiver record; `G01 (v2.0.0) §5.1.2` sets Repository Owner merge authority; `DESIGN.md §5` and `ARCHITECTURE.md §5` require explicit Repository Owner authorization before modifying Finalized UI Areas and Protected Working Areas. The Pageworks report names no Inspector, Inspection Reviewer, Approver, or Assigned Owner, and lists six files requiring authorization without producing a Protected-Area Authorization or `A04 §5.4` waiver record.

**D-6 — Library and product calendars are disconnected.** `A04 (v1.2.1) §5.1.2` governs library audit triggers, and the monthly `governance-watch` cron checks `Library-Index.md` and `tools/known-issues.json`. Products have no declared inspection cadence and no manifest entry for `tools/governance_watch.py` to monitor.

**D-7 — The automation boundary is undefined.** The library runs 15 automated checks; `check-static.mjs` runs policy checks, but `[tailwind-invalid]` is a hardcoded two-pattern denylist (`py-0.2`, `ring-dashed`) rather than a token-aware resolution check—which is why F-01 (`gap-space-1.5` and `px-space-2.5` compiling to `0 px`) shipped. Nothing obliges a deterministic finding to converge into a pull request (`PR`)-blocking check.

### 2.3 What the 2026-12-07 inspection demonstrates

The report is strong on measurement and weak on governance structure. It groups findings into `P0` (F-01, F-02), `P1` (F-03–F-11), and `P2`/`P3` clusters—mixing priority and defect category in one axis. Its §6 remediation roadmap outlines one-concern `PR`s (requiring finer splitting in a few bundled entries) and already contains the measured evidence a `G03` record needs—scope, commit `4bc3100`, viewports, themes, baseline references, and per-finding measured behavior. The gap is method, tracking, and cross-product portability, not analysis.

---

## 3. Goals, Non-Goals, and Anti-Goals

### Goals
- **G-1** One controlled vocabulary and routing table (`G03 §5.1`) for the five assessment activities, shared by every Irvantri Standards offering.
- **G-2** One severity language org-wide: `A04` (`Critical` / `Major` / `Minor`) for non-conformities, paired with `G03` `Priority` (`Blocking` / `Required` / `Advisory`) and `Classification` (`Non-Conformity` / `Observation`) so no product invents `P0`–`P3`.
- **G-3** A mandatory 18-field finding schema (`G03 §5.5.5`) satisfying `A04 §5.2.2` with tiered compact recording for `Advisory` observations (`§5.5.8`).
- **G-4** A machine-readable YAML Ain't Markup Language (`YAML`)-fronted, ten-section report structure (`TPL-G03-01`) generalizing across `Repository-Backed`, `Authoring Repository`, and `Non-Repository Deliverable` Subject Profiles.
- **G-5** Named roles and an explicit **Protected-Area Authorization** path (distinct from `H02 §4` *Owner Authorization* for `Restricted Actions`), plus `A04 §5.4` waiver linkage.
- **G-6** Enforceable per-product cadence declared in `AGENTS.md` and mirrored in `standards-design/tools/product-inspections.json` for `tools/governance_watch.py`.
- **G-7** An automation-convergence rule: every deterministic finding under a `Repository-Backed` profile becomes a `PR`-blocking `CI` check (with a shrinking baseline where pre-existing violations exist).
- **G-8** Narrow library rollup registration for inspections that change a standard, produce or close a waiver, establish a reusable precedent, or establish a subject's first conforming baseline.

### Non-Goals
- Re-verifying, re-measuring, or altering the substance of the 2026-12-07 Pageworks findings.
- Altering `A04` severity tiers (`Critical`/`Major`/`Minor`), non-waivable `Critical` rules, or `H01`/`B`–`E` technical criteria. *(Note: a small targeted `A04` alignment revision is planned at `G03 v1.0.0` promotion to clarify pre-existing product-inspection `Major` gating and routine local finding storage.)*
- Replacing `check-static.mjs`, `scripts/e2e/verify-pageworks.mjs`, `tools/library_checks.py`, or `live-smoke.yml`.
- Restating design or domain criteria inside `G03` or imposing a UI-only defect taxonomy on non-UI products.

### Anti-Goals
- Creating a second severity scale alongside `A04`.
- Treating `G03` as a design requirement document or forcing PR reviews and CI runs through inspection-report templates (`G03 §5.1` routes them to `G01` and `H01`).
- Requiring every product to run the same checks or use the same criteria catalog.
- Letting an `Inspection` report block a release as a whole (only qualifying findings gate release).

---

## 4. Constraints

- **`A01 (v3.0.0) §5.1.4` precedence:** Series `A` prevails over Series `B`–`H`. Until `A04` receives its planned targeted alignment at `G03 v1.0.0` promotion, `A04` rules prevail on any overlap.
- **`A04 (v1.2.1) §5.2.1` severity ownership:** `Critical` / `Major` / `Minor` tiers, SLAs, non-waivable `Critical` (`§5.4.3`), and `Minor` non-conformities (`§4`, `§5.4.2`) remain authoritative.
- **`A04 (v1.2.1) §5.5.1`–`§5.5.3`:** Governance Records follow `A02` naming, carry a nine-field header, register in `Library-Index.md` §7 on the same calendar date, and remain immutable once terminal.
- **`A02 (v4.0.0) §5.4.5` & `§5.5.1`:** No version suffixes in active filenames; `standards-design` does not create `docs/audits/` (controlled library records reside in `05_Records/`). **`§5.7.2`:** version-pinned citation syntax `[CODE] (vMAJOR.MINOR.ERRATA) §[Clause]`.
- **`G01 (v2.0.0) §5.5` & `§5.8.8`:** One issue → one branch → one PR; one concern per PR; `R0`–`R2` Risk Classes; Architecture Decision Records (`ADR`s) in `docs/adr/NNNN-title.md`; `AGENTS.md` ≤ 150 lines.
- **`H01 (v2.0.0) §5.6.1` & `§5.8.1`:** Scheduled jobs are never Required Checks; deployed `R1`/`R2` UI `PR`s record a manual keyboard and screen-reader spot check.
- **`H02 (v2.0.0) §4` & `§5.8`:** *Owner Authorization* is reserved exclusively for single-use `Restricted Actions`; protected code areas use `G03`'s **Protected-Area Authorization**.
- **`C01 (v1.1.2) §5.6.1` & `C02 (v1.4.0) §5.2`:** Controlled artifacts use `en-US` spelling (`artifact`, `catalog`, `judgment`, `behavior`, `standardize`), unspaced em dashes, and first-occurrence acronym expansions.
- **Repository layout:** Working design and plan documents live in `standards-pageworks/docs/superpowers/`; normative library artifacts live in `standards-design`.

---

## 5. Approaches Considered & Chosen

### Approach A — Cross-product standard `G03` in Series G (Chosen)
A new standard in **Standards Design**, Series G (Processes & Delivery), where `§5.1` defines the shared five-activity vocabulary and routing, and `§5.2`–`§5.11` govern **Inspections** across three Subject Profiles (`Repository-Backed`, `Authoring Repository`, `Non-Repository Deliverable`). Paired with `TPL-G03-01` and `REC-A04-044`.
- **Why chosen:** Cleanly separates *activity routing* (`G03 §5.1`) from *inspection execution* (`G03 §5.2`–`§5.11`), avoids forcing `Review`/`Verification`/`Gate` into inspection reports, generalizes across UI and non-UI subjects via Subject Profiles and subject-owned defect taxonomies, and integrates with `Library-Index.md` and `tools/governance_watch.py`.

### Approaches Not Chosen
- **Approach B — Extend `A04` with cross-product inspection clauses:** Mixes compliance severity/waiver/audit ownership with inspection method across non-library profiles.
- **Approach C — New `H03` in Series H:** Series H owns automated `CI` gates and security (`H01`, `H02`), whereas inspections are judgment-bearing and periodic.
- **Approach D — Product-local playbooks:** Copies drift, cannot be version-pinned, and leave no library visibility.
- **Approach E — Apply inspection checks identically to all 5 activities:** Fails because PR reviews (`G01`) and CI runs (`H01`) cannot satisfy 18-field inspection-report checks.

---

## 6. Settled Specification

### 6.1 Controlled vocabulary and activity routing (`G03 §5.1`)

| Term | Basis of judgment | Trigger | Output | Governing standard | Binding force |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`Inspection`** | Judgment against a criteria catalog | Scheduled, event-driven, pre-release, or ad hoc | Inspection Report (`TPL-G03-01`) | `G03` | Advisory as a document; individual findings gate per `G03 §5.1.4` |
| **`Audit`** | Section 6 checks of `Approved` standards | Event-driven, pre-release, or scheduled | Audit Record (`REC-A04-`) | `A04` | Binding |
| **`Review`** | Evaluation of a specific change or artifact | Per artifact | Decision plus `ADR` or `REC-` | `G01` | Binding for that artifact |
| **`Verification`** | Automated, deterministic check | Every push and pull request | Pass/fail plus CI run | `H01` | Binding |
| **`Gate`** | Blocking workflow checkpoint | Merge, release | Gate record (`REC-A04-` or check) | `A04 §5.1.5`, `H01 §5.1`, `G02 §5.4` | Binding |

The 2026-12-07 Pageworks report is an **Inspection**, not an Audit. Under `G03 §5.8.4` and the planned `A04` alignment revision (`§5.2.1`–`§5.2.3`), routine product-local findings live and close in the product report, while qualifying baselines, waivers, `Critical` findings, and cross-standard conflicts roll up to `05_Records/`.

### 6.2 Finding classification, Severity mapping, and Release Recommendation

Every finding carries three classification fields (`Priority`, `Classification`, and—for non-conformities—`Severity` per `A04 §5.2.1`) plus universal `Status` (`Open`, `Waived`, `Accepted Risk`, `Closed`).

**Priority (`G03 §5.5.2`) — release gating and remediation order:**

| Priority | Objective Criteria | Release effect | Remediation window |
| :--- | :--- | :--- | :--- |
| `Blocking` | Causes loss or corruption of core function or output, a broken build or deployment, an inaccessible primary operation, unrecoverable data loss, statutory/contractual/security exposure (`A04 §5.2.1`), **or** an explicit release precondition recorded by the Approver | Release SHALL NOT proceed until `Closed`, `Waived` (non-`Critical` non-conformities only per `A04 §5.4`), or `Accepted Risk` (Approver-signed `Blocking` observation) | Per `A04 §5.2.1` where a non-conformity; otherwise the recorded Due Date |
| `Required` | Measurable deviation from a mandated metric or an `Approved` `SHALL`/`SHALL NOT` breach without `Blocking` criteria | Newly introduced `SHALL`/`SHALL NOT` breaches require closure or waiver before release (`A04 §5.4.1`); pre-existing `Major` defects surfaced on an already-released subject block release once overdue (`A04 §5.2.4`) | Per `A04 (v1.2.1) §5.2.1` (`Major`: 15 business days; `Minor`: 30 calendar days) |
| `Advisory` | Editorial, nomenclature, usability, maintainability, visual, or process improvement with no functional, normative `SHALL`/`SHALL NOT`, legal, or security impact | Does not block release | 30 calendar days, or Repository Owner discretion |

**Classification (`G03 §5.5.3`):**
- `Non-Conformity` — fails a `SHALL` or `SHALL NOT` clause of an `Approved` standard without an active waiver, **or** constitutes a `Minor` non-conformity under `A04 §5.2.1` (including undocumented deviations from `SHOULD`/`SHOULD NOT` clauses per `A04 §5.4.2`, editorial defects in controlled items, or overdue standard reviews).
- `Observation` — breaches no `Approved` clause (including documented `SHOULD` deviations, subject-local criteria deviations, and quality improvements); carries no `A04` remediation SLA.

**Mandatory mapping (`G03 §5.5.6`):**

| `A04` severity | `G03` priority | Release effect |
| :--- | :--- | :--- |
| `Critical` | `Blocking` | Blocked; **non-waivable** (`A04 §5.4.3`); containment 2 business days, closure 5 business days (`A04 §5.2.1`) |
| `Major` | `Required`, or `Blocking` where `5.5.2` `Blocking` criteria are met | Blocked if `Blocking`, newly introduced (`A04 §5.4.1`), or overdue past 15 business days (`A04 §5.2.4`) |
| `Minor` | `Advisory`, or `Required` if breaching a mandated measurable metric | Not blocked unless newly introduced `SHALL` breach (`A04 §5.4.1`); closure 30 calendar days |
| `—` (`Observation`) | `Blocking`, `Required`, or `Advisory` per `5.5.2` | Blocked only if `Blocking` and neither `Closed` nor Approver-signed `Accepted Risk` |

**Deterministic Release Recommendation (`G03 §5.11.4`):**

| Condition (evaluated top to bottom) | Recommendation |
| :--- | :--- |
| Any open unwaived `Blocking` finding (including `Blocking` observation without Approver-signed `Accepted Risk`), open `Critical` non-conformity, newly introduced unwaived `SHALL`/`SHALL NOT` breach, or overdue unwaived `Major` non-conformity | `Blocked` |
| No blocking condition holds, **and** at least one finding is `Open` (pre-existing in-SLA `Required`, or `Advisory`), `Waived`, `Accepted Risk`, or pending `Protected-Area Authorization` | `Proceed with conditions` |
| Every finding is `Closed` or zero findings recorded | `Proceed` |

### 6.3 Defect classes (`G03 §5.5.4`)

Defect taxonomies are **subject-owned** (`General` fallback where none is approved). `G03` imposes no UI- or domain-specific list. Where a taxonomy includes security or supply-chain defects, criteria remain in `H02 (v2.0.0)` and are referenced rather than restated.

The **Standards Pageworks UI Pilot Taxonomy** (`10` product-local triage classes):
1. `Clipping & Overflow`
2. `Broken CSS & Token Resolution`
3. `Accessibility & Focus`
4. `Layout & Alignment Parity`
5. `Control Sizing & Touch Targets`
6. `Nomenclature & Terminology`
7. `Typography & Monospace Boundary`
8. `Dead Code & Drift`
9. `Performance & Build`
10. `Security & Supply Chain` *(references `H02` where applicable)*

### 6.4 Evidence grades (`G03 §5.6`)

- `Measured` — measured value or tool output recorded with Result, Method, and Subject (`A04 §5.1.6`).
- `Judgment` — evaluator assessment on a criterion that cannot be measured quantitatively; marked informative and never the sole basis for a `Blocking` finding.

### 6.5 Mandatory finding schema (`G03 §5.5.5` & `§5.5.8`)

Fields 1–7 match `A04 §5.2.2` (with `Status` expanded to track observations universally); Fields 8–18 are `G03` fields. Under **`§5.5.8` Tiered Finding Recording**, every `Blocking`, `Required`, and `Non-Conformity` finding records all 18 fields, while `Advisory` `Observation` findings may use the §5.2 compact summary table in `TPL-G03-01`.

| # | Field | Requirement | Basis |
| :---: | :--- | :--- | :--- |
| 1 | `Finding ID` | Always | `A04 §5.2.2` |
| 2 | `Affected Item` | Always | `A04 §5.2.2` |
| 3 | `Violated Clause / Check ID` | Non-conformities (`—` for observations) | `A04 §5.2.2` |
| 4 | `Severity` (`Critical`/`Major`/`Minor`) | Non-conformities (`—` for observations) | `A04 §5.2.1` |
| 5 | `Assigned Owner` | Always | `A04 §5.2.2` |
| 6 | `Due Date` (`YYYY-MM-DD`) | Always | `A04 §5.2.2`, `C04` |
| 7 | `Status` (`Open`/`Waived`/`Accepted Risk`/`Closed`) | Always (`Waived` for non-conformities; `Accepted Risk` with Approver sign-off) | `A04 §5.2.2`, `G03` |
| 8 | `Priority` (`Blocking`/`Required`/`Advisory`) | Always | `G03 §5.5.2` |
| 9 | `Classification` (`Non-Conformity`/`Observation`) | Always | `G03 §5.5.3` |
| 10 | `Defect Class` | Always | `G03 §5.5.4` |
| 11 | `Evidence Grade` (`Measured`/`Judgment`) | Always | `A04 §5.1.6` |
| 12 | `Evidence` — Result / Method / Subject | When `Measured` | `A04 §5.1.6` |
| 13 | `Inspection ID` and scope reference | Always in full records (`§5.5.8`) | `G03` |
| 14 | `Reproduction` — environment, configuration, dataset, interface, state, steps | Always in full records (`§5.5.8`) | `G03` |
| 15 | `Protected / Finalized Area` flag and `Protected-Area Authorization` reference | When item lies in a protected or finalized area | `G03 §5.7.4`, `A04 §5.4` |
| 16 | `Remediation PR` | Once assigned (`N/A` for non-repository deliverables) | `G01 §5.5` |
| 17 | `Closure Evidence` | Before `Closed` | `A04 §5.2.3` |
| 18 | `Automation Gap` — machine-detectable yes/no, check ID, target workflow | Always in full records (`§5.5.8`) | `G03 §5.10` |

### 6.6 Report structure (`TPL-G03-01`)

Machine-readable `YAML` metadata frontmatter followed by ten fixed numbered sections (`§1`–`§10`), with the metadata table inside `## 1. Metadata`:

1. **Metadata** — Inspection ID, Activity (`Inspection`), Subject Profile, Subject Type, Subjects, Date, Status, Inspected commit/version, Inspector, Inspection Reviewer, Approver, Inspection cadence, Next review, Draft pilot flag, Scope in/out
2. **Method** — subjects inspected, applicable environments, interfaces/states, samples/fixtures, tools with versions, sampling strategy and limitations, evaluator expertise and user participation, profile clauses marked `N/A`
3. **Criteria Catalog** — normative standards (version-pinned per `A02 §5.7.2`, non-`Approved` marked informative) and subject-local criteria
4. **Summary** — counts by priority, defect class, classification, and deterministic Release / Promotion Recommendation (`G03 §5.11.4`)
5. **Findings** — `5.1` full 18-field records (`Blocking`, `Required`, `Non-Conformity`) and optional `5.2` compact summary table (`Advisory` `Observation`)
6. **Protected & Finalized Areas** — findings requiring Repository Owner **Protected-Area Authorization** (or `A04 §5.4` waiver)
7. **Remediation Plan** — one concern per PR (`G01 §5.5`) or non-PR task, Risk Class, Protected-Area Authorization, `H01 §5.8.1` manual spot checks where applicable, observable acceptance criteria
8. **Automation Gaps** — deterministic checks, target `PR`-blocking workflow (or `N/A` per profile), pass/fail criteria, standing backlog across reports
9. **Closure Log** — updated as findings close, with objective criterion + measurement evidence confirmed independently
10. **Review Date** — next scheduled review or cadence

### 6.7 Roles and authority (`G03 §5.7`)

| Role | Accountable for | May be an agent | Authority limit |
| :--- | :--- | :--- | :--- |
| **Inspector** | Executes inspection; records findings with evidence | Yes | May propose findings only |
| **Inspection Reviewer** | Validates findings, reclassifications, and closure evidence | Yes | May not close a non-conformity without objective closure evidence (`A04 §5.2.3`) |
| **Repository Owner (Approver)** | Grants Protected-Area Authorization, approves waivers and `Accepted Risk`, accepts release recommendation | No | Sole authority (`A01 §5.1.3`, `A04 §5.4.7`, `G01 §5.1.2`) |
| **Author** (`C02 §4`) | Implements remediation PR for accepted findings | Yes | May not close findings; may not edit protected areas without Protected-Area Authorization |

**Protected-Area Authorization** governs protected working areas and finalized UI areas (`DESIGN.md §5`, `ARCHITECTURE.md §5`) and is explicitly distinct from `H02 §4` / `§5.8` *Owner Authorization* for `Restricted Actions`.

### 6.8 Triggers and cadence (`G03 §5.2`)

- Triggers: Event-driven (15 business days), Scheduled (Owner-declared cadence, default annual), Pre-release, Ad hoc.
- Repository-backed products declare `Inspection cadence: <period>` in `AGENTS.md` (with `TPL-G01-01` alignment planned at `G03 v1.0.0` promotion) and mirror cadence, last inspection date, and baseline record in `standards-design/tools/product-inspections.json` so `tools/governance_watch.py` alerts centrally without cross-repo polling.

### 6.9 Subject Profiles, artifact locations, and registration (`G03 §2.1`, `§5.8`)

| Artifact | Subject Profile / Repository | Path convention | Registered? |
| :--- | :--- | :--- | :--- |
| Inspection report | Repository-backed (`standards-pageworks`, etc.) | `docs/audits/YYYY-MM-DD-<scope>-inspection-report.md` | Not unless `§5.8.4` triggers a rollup `REC-` |
| Library / rollup Inspection record | `standards-design` (`05_Records/`) | `05_Records/REC-G03-[001–999]_Title-Words.md` (or `REC-A04-`) | Yes — `Library-Index.md` §7 (`A04 §5.5.2`) |
| Non-repository deliverable report | Deliverable directory / governing repo | `YYYY-MM-DD-<scope>-inspection-report.md` | Yes if qualifying under `§5.8.4` |
| Audit, Gate, Decision, or Waiver record | `standards-design` (`05_Records/`) | `05_Records/REC-A04-[001–999]_Title-Words.md` | Yes — `Library-Index.md` §7 |
| Architecture Decision Record (`ADR`) | Product repository | `docs/adr/NNNN-short-title.md`, indexed in `docs/adr/README.md` | No |

### 6.10 Automation convergence (`G03 §5.10`)

Under the Repository-Backed Profile, deterministic findings become `PR`-blocking CI checks (`H01 (v2.0.0) §5.6.1`—never scheduled jobs) in the same cycle as the fix, or carry Approver-signed `Accepted Risk`. Checks addressing pre-existing violations ship with a shrinking baseline/ratchet; new checks preventing freshly fixed `Blocking`/`Critical` bugs with zero remaining baseline violations enforce zero immediately. Section 8 persists as a standing backlog.

### 6.11 Remediation & Closure (`G03 §5.9`, `§5.11`)

Remediation follows `G01 (v2.0.0) §5.5` (one concern per PR) and `H01 (v2.0.0) §5.8.1` (manual keyboard/screen-reader spot checks on deployed UI PRs). Closure requires objective criterion + measurement evidence confirmed independently (`G03 §5.7.5`).

### 6.12 Draft Pilot sequence prior to `G03 v1.0.0` approval

Because `A01 §5.4.2` forbids citing a `Draft` standard as binding, `G03` is validated via **two explicitly marked non-binding Draft Pilots** (`draft_pilot: true`) before promotion to `v1.0.0`:
1. **Draft Pilot 1 (UI / Deployed App):** `standards-pageworks/docs/audits/2026-12-07-ui-ux-inspection-report.md` restructured to `TPL-G03-01` without re-measurement.
2. **Draft Pilot 2 (Non-UI Subject):** Inspection of `standards-design/04_Publications/PUB-05_AI-Assisted-Development-Adoption-Guide.md` using a publication/documentation defect taxonomy and `Authoring Repository` profile (`05_Records/`).

Following both pilots, `G03` promotes to `v1.0.0` alongside the targeted `A04` alignment (`§5.2.1`–`§5.2.3`, `§5.4.1`), `TPL-G01-01` cadence field, `tools/product-inspections.json` + `tools/governance_watch.py` update, and `PUB-05` adoption guidance (`A01 §2.2`).

### 6.13 Clause architecture of `G03`

| Section | Content |
| :--- | :--- |
| §1 | Purpose and six principles |
| §2 | Scope & Applicability (`§2.1` Subject Profiles, `§2.2` Out of Scope, `§2.3` Conformance Date) |
| §3 | Normative References (`A01`, `A02`, `A04`, `C01`, `C02`, `C04`, `G01`, `G02`, `H01`, `H02`, `Library-Index.md`, `TPL-G03-01`) |
| §4 | Terms & Definitions |
| §5.1 | Activity Classification & Vocabulary (five-activity routing) |
| §5.2 | Triggers & Cadence (`AGENTS.md` + `tools/product-inspections.json`) |
| §5.3 | Scope & Method Disclosure (sampling, expertise, `N/A` profiles) |
| §5.4 | Criteria Catalog & Version-Pinned Citations |
| §5.5 | Finding Schema & Classification (`Priority`, `Classification`, `Defect Class`, 18 fields, `§5.5.8` tiered recording) |
| §5.6 | Evidence & Measurability (`Measured` vs `Judgment`) |
| §5.7 | Roles, Authority & Protected-Area Authorization (`Author` per `C02`, distinct from `H02` `Owner Authorization`) |
| §5.8 | Report Structure & Artifact Locations (`TPL-G03-01` + Subject Profiles) |
| §5.9 | Remediation Planning (`G01 §5.5`, `H01 §5.8.1`) |
| §5.10 | Automation Convergence (`H01 §5.6.1`) |
| §5.11 | Closure, Waivers & Release Recommendation (`§5.11.4` decision matrix) |
| §6 | Conformance & Verification (`G03-C1`–`G03-C12` + standard waiver note) |
| §7 | Linked Artifacts (`TPL-G03-01`) |
| §8 | Revision History |

---

## 7. Worked Example — Mapping the 2026-12-07 Pageworks Inspection (Draft Pilot 1)

### 7.1 Report section to template section

| 2026-12-07 report | `TPL-G03-01` section | Change required |
| :--- | :--- | :--- |
| Top metadata table | `YAML` frontmatter + `§1` Metadata | Add `YAML` frontmatter, `Subject Profile`, `Activity`, `Inspector`, `Inspection Reviewer`, `Approver`, `Inspection cadence`, `Draft pilot: true` |
| Viewports / themes / scope header rows | `§2` Method | Split into `§2` with tools/versions, sampling strategy/limitations, evaluator expertise |
| "Normative baseline" row | `§3` Criteria Catalog | Version-pin every citation per `A02 §5.7.2` |
| Executive summary and category table | `§4` Summary | Add counts by priority, classification, and deterministic `Release recommendation` |
| `§1` `F-01`–`F-11` and `§2`–`§4` clusters | `§5` Findings (`5.1` + `5.2`) | Replace `P0`–`P3` with Priority/Classification/Severity/18 fields (`5.1`), compact `Advisory` observations (`5.2`) |
| `§5` Protected and Finalized table | `§6` Protected & Finalized Areas | Add `Protected-Area Authorization` or waiver reference per row |
| `§6` Roadmap | `§7` Remediation Plan | Map one-concern PRs (`R1.1`–`R6.3`), Risk Classes, `H01 §5.8.1` manual spot checks, observable acceptance criteria |
| — (absent) | `§8` Automation Gaps | Add `T1`–`T6` automation backlog |
| — (absent) | `§9` Closure Log | Seed with all findings as `Open` |
| — (absent) | `§10` Review Date | Record next review date and cadence |

### 7.2 Finding classification and one-concern PR mapping

The mapping converts `P0` → `Blocking` and `P1` → `Required`, with **one explicit reclassification (`F-10`)**: originally `P1` in the pilot report, `F-10` is elevated to **`Blocking`** under `G03 §5.5.2` because unassociated form labels across 8 `PresentationEditor` controls, an escaped modal focus trap in `AssetInspectDialog`, and suppressed focus rings render primary keyboard and assistive-technology operation inaccessible.

| Report ID | Subject | Priority | Classification | Defect class | Machine-detectable | Risk class | Plan PR |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| F-01 | Dead fractional spacing tokens compile to `0 px` | `Blocking` | Non-Conformity (`Major`, `B04 (v1.3.0) §5.1.1`) | Broken CSS & Token Resolution | **Yes** — token-aware utility check (`T1`) | `R1` (`R2` if `scripts/`) | `R1.1` |
| F-02 | `320 px` reflow clipping and horizontal overflow | `Blocking` | Non-Conformity (`Major`, `D02 (v2.1.0) §5.1.2`) | Clipping & Overflow | Partly — `320 px` sweep (`T4`, WCAG `1.4.10` rules) | `R2` (protected) | `R6.1` |
| F-03 | Prose gutter `+` trigger clipped below `640 px` | `Required` | Non-Conformity (`Major`, `D02 (v2.1.0) §5.1.2`) | Clipping & Overflow | Partly | `R1` | `R2.1` |
| F-04 | Structured panels squeeze tables, waste vertical space, lack `< 768 px` card reflow | `Required` | Non-Conformity (`Major`, `D03 (v2.2.0) §5.3.3`) | Layout & Alignment Parity | No | `R1` | `R2.2` |
| F-05 | `All statuses` dropdown clips the 7th status (`Deprecated`) | `Required` | Non-Conformity (`Major`, `D03 (v2.2.0) §5.2.6`) | Clipping & Overflow | Partly | `R2` (finalized) | `R6.2` |
| F-06 | Storage error alert clips bottom `~36 px` of active views | `Required` | Non-Conformity (`Major`, `D02 (v2.1.0) §5.4.1`) | Clipping & Overflow | Partly | `R1` | `R1.2` |
| F-07 | Mobile preview drawer crushes `<`/`>` chevrons, truncates `Page 4 of 7` | `Required` | Non-Conformity (`Major`, `B04 (v1.3.0) §5.1.4`) | Control Sizing & Touch Targets | Partly | `R1` | `R3.1` |
| F-08 | Hovered sidebar actions overlap labels; collapse probe under-measures by `8 px` | `Required` | Observation | Layout & Alignment Parity | No | `R1` | `R1.3` |
| F-09 | Dark mode `Import folio` border renders dark-on-dark | `Required` | Non-Conformity (`Major`, `B02 (v2.3.0) §5.7`) | Accessibility & Focus | **Yes** — theme contrast pairs (`T3`) | `R1` | `R1.4` |
| F-10 | Unassociated labels, missing dialog Tab trap, suppressed focus rings *(reclassified from `P1` to `Blocking` for inaccessible primary keyboard operation)* | `Blocking` | Non-Conformity (`Major`, `D03 (v2.2.0) §5.2.1`, `D04 (v2.0.0) §5.2.4`) | Accessibility & Focus | **Yes** — axe-core + focus-trap check (`T5`) | `R1` | `R3.2` |
| F-11 | Left/right sidebar parity and `PresentationOutlineRail` bottom `Add slide` CTA | `Required` | Non-Conformity (`Major`, `D02 (v2.1.0) §5.4.1`) | Layout & Alignment Parity | No | `R2` (protected) | `R3.3` |
| Clusters (`§2`–`§4`) | Off-tier sizing, `< 12 px` separation, `4 px` grid drift | `Required` / `Advisory` | Non-Conformities (`B04 §5.1.1, §5.1.5`) & Observations | Control Sizing & Touch Targets | Partly (`T2`) | `R1` | `R4` |
| Clusters (`§4B`–`D`) | Retired nomenclature, `font-code` misuse, orphaned files | `Required` / `Advisory` | Non-Conformities (`C02`, `C03`) & Observations | Nomenclature / Dead Code | **Yes** (`T6`) | `R0`/`R1` | `R5` |
| `ConfirmDialog` (`§5`) | `w-full max-w-md` `0 px` horizontal viewport margin on `< 448 px` | `Advisory` | Observation | Layout & Alignment Parity | No | `R2` (finalized) | `R6.3` |

---

## 8. Owner Decisions

Decided by the Repository Owner on `2026-12-07` and recorded in `REC-A04-044` and ADR `0023`:

| ID | Question | Decision |
| :--- | :--- | :--- |
| O-1 | How do `A04` severity tiers and `G03` release gating compose? | **Keep `A04` severity tiers (`Critical`/`Major`/`Minor`) and non-waivable `Critical` unchanged; add `G03` `Priority` for release gating, and execute a targeted `A04` alignment revision (`§5.2.1`–`§5.2.3`, `§5.4.1`) at `G03 v1.0.0` promotion** to distinguish pre-existing periodic-inspection `Major` SLAs from newly introduced `PR` breaches and confirm routine local finding storage |
| O-2 | Rename `docs/audits/` to an inspections directory (`docs/<inspections>/`)? | **Keep `docs/audits/`** for repository-backed products (`G03 §5.8.3`); store Authoring Repository records in `05_Records/` (`A02 §5.5.1`) and non-repository reports alongside their deliverable |
| O-3 | Should the library keep a rollup of product conformance? | **Yes, under a narrow rule (`G03 §5.8.4`).** Register an inspection in `05_Records/` and `Library-Index.md` §7 when it changes a standard, produces or closes a waiver, establishes a reusable precedent, or is a subject's first conforming baseline |
| O-4 | Who sets and tracks inspection cadence? | **The Repository Owner per product**, declared in `AGENTS.md` (with `TPL-G01-01` alignment at `v1.0.0`) and mirrored in `standards-design/tools/product-inspections.json` so `tools/governance_watch.py` alerts centrally |
| O-5 | How do library consistency reviews map? | **Keep `A04` consistency reviews as `Audit`s** under `A04`, using `G03 §5.1` vocabulary |
| O-6 | Does `G03` standardize security criteria or defect classes? | **No.** Defect taxonomies are subject-owned (`G03 §5.5.4`); security criteria remain in `H02 (v2.0.0)` and are referenced |

---

## 9. Definition of Done for This Design

- [x] The Repository Owner has answered O-1 through O-6 (`2026-12-07`).
- [x] `G03` has a coherent clause architecture (`§§1`–`8`, `§5.1` activity routing + `§5.2`–`§5.11` Inspections across Subject Profiles), authored as `Draft` (`v0.1.0`) in `en-US` with version-pinned checks `G03-C1`–`G03-C12`.
- [x] `TPL-G03-01` reproduces the `YAML` frontmatter, ten numbered sections with Metadata in `§1`, 18-field finding schema, and `§5.2` compact `Advisory` table.
- [x] Draft Pilot 1 (`standards-pageworks/docs/audits/2026-12-07-ui-ux-inspection-report.md`) and Draft Pilot 2 (`standards-pageworks/docs/superpowers/pilots/2026-12-07-pub-05-draft-pilot-inspection-report.md`) have been completed while `G03` is `Draft` (`v0.1.0`), proving cross-product portability and surfacing three Phase 3 refinements (`tools/build_readme.py` multi-prefix `REC-` range fix, `TPL-G03-01` `A04 §5.5.1` header alignment note for `05_Records/`, and `A01 §5.9.4` Draft Pilot home).
- [x] `G03` (`v1.0.0`), `TPL-G03-01`, the targeted `A04` (`v1.3.0`) alignment, `TPL-G01-01`, `tools/product-inspections.json` + `tools/governance_watch.py`, `PUB-05` (`v1.2.0`) adoption guidance, `REC-G03-001`, and `REC-A04-045` have been completed in `standards-design` working tree for PR/Owner approval (`standards-design` `make check` green).
- [x] The follow-up plan (`standards-pageworks/docs/superpowers/plans/2026-12-07-inspection-audit-review-standardization.md`) tracks every task cleanly through promotion and one-concern remediation.
