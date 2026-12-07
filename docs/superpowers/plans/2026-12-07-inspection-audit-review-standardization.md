# Inspection, Audit & Review Standardization — Implementation Plan

**Date:** 2026-12-07  
**Status:** In progress — Phase 3 (`Task 5`, `G03 v1.0.0` promotion wave) staged in `standards-design` working tree for PR/Owner approval; ready for Phase 4 (`Tasks 6–8`)  
**Design:** `standards-pageworks/docs/superpowers/specs/2026-12-07-inspection-audit-review-standardization-design.md`

**Scope note.** `G03` is a cross-product standard: `§5.1` defines the shared five-activity vocabulary and routing, and `§5.2`–`§5.11` govern **Inspections** across Subject Profiles (`Repository-Backed`, `Authoring Repository`, `Non-Repository Deliverable`). Pageworks supplies Draft Pilot 1 (User Interface (`UI`)), and `PUB-05` supplies Draft Pilot 2 (non-UI) while `G03` remains `Draft` (`v0.1.0`), preventing any approval deadlock.

---

## Execution Status

| Task | State | Evidence |
| :--- | :--- | :--- |
| Task 1 — Owner Decision & ADR `0023` | **Done** | ADR `0023` authored and indexed; O-1 to O-6 decided |
| Task 2 — `G03` (`Draft`), `TPL-G03-01` (`Planned`), `REC-A04-044` | **Done (drafted, awaiting Draft Pilots)** | `G03` at `Draft` (`v0.1.0`); `TPL-G03-01` at `Planned`; `REC-A04-044` at `Approved`; `Library-Index.md` at `v2.5.0`; `README.md` reports `27` binding standards + `` `G03` `Draft` ``; `make check` green — 15 of 15 library checks pass |
| Task 3 — Draft Pilot 1: UI Pilot (`standards-pageworks`) | **Done (Draft Pilot complete)** | `standards-pageworks/docs/audits/2026-12-07-ui-ux-inspection-report.md` restructured to `TPL-G03-01` (`draft_pilot: true`, `Blocked`: `3` `Blocking`, `12` `Required`, `9` `Advisory`; `14` `Major` non-conformities, `10` observations) without re-measurement |
| Task 4 — Draft Pilot 2: Non-UI Pilot (`PUB-05`) | **Done (Draft Pilot complete)** | `standards-pageworks/docs/superpowers/pilots/2026-12-07-pub-05-draft-pilot-inspection-report.md` (`draft_pilot: true`, `Proceed with conditions`: `0` `Blocking`, `2` `Required`, `5` `Advisory`; `4` non-conformities, `3` observations; `132/132` clause citations verified) + 3 Phase 3 lessons captured |
| Task 5 — Approval Wave & Library Alignment | **Done (ready for PR/approval)** | `G03 (v1.0.0)` & `TPL-G03-01` `Approved`; `A04 (v1.3.0)`; `TPL-G01-01` & `standards-design/AGENTS.md` cadence; `tools/product-inspections.json` + `governance_watch.py` + `build_readme.py` multi-prefix fix + `library_checks.py` internal `pub-manifest` check; `PUB-01` (`v2.2.12`), `PUB-02` (`v2.4.0`), `PUB-03` (`v1.6.1`), `PUB-05` (`v1.2.0`); `REC-G03-001` (`Open`) & `REC-A04-045` (`Closed`); `make check` green |
| Task 6 — Declare Cadence & Product Skill (`standards-pageworks`) | **Not started** | Follows Task 5 (`G03 v1.0.0` promotion) |
| Task 7 — Close Automation Gaps (`standards-pageworks`) | **Not started** | Independent code/CI work (`G01`/`H01`); may execute without waiting on Task 5 |
| Task 8 — Execute One-Concern Remediation Stream (`standards-pageworks`) | **Not started** | Independent code/UI remediation (`G01`/`H01`); `R1.1`–`R6.3` may proceed in parallel with Tasks 3–5 once Task 7 checks (where applicable) and Protected-Area Authorizations are ready |

**Deviation from initial draft.** Task 2 authored `G03` as `Draft` (`v0.1.0`) and `TPL-G03-01` as `Planned` rather than promoting directly to `v1.0.0` (`A01 §5.4.1`, `§5.9.2`). `Library-Index.md` Section 9 coverage summary set Draft count to `1` and corrected Approved count from `23` to `27` (`G01`, `G02`, `H01`, `H02`), `PUB-02` (`v2.3.6`) and `PUB-03` (`v1.6.1`) synced manifests to `Library-Index.md (v2.5.0)`, and `tools/build_readme.py` was updated so `README.md` excludes `Draft` standards from the binding count (`27`) while displaying ``; `G03` `Draft` ``.

---

## Global Constraints

- **One concern per PR.** Every task touching a repository produces its own branch `<type>/<issue#>-<slug>`, its own GitHub issue, and its own pull request (`PR`) (`G01 (v2.0.0) §5.5`).
- **Standards first.** Any normative rule lands in `standards-design` before becoming binding in a product (`REC-A04-031`, `standards-pageworks/AGENTS.md §1.4`). Informative `Draft` pilot exercises are explicitly marked `draft_pilot: true` per `A01 (v3.0.0) §5.4.2`.
- **Precedence.** `A04 (v1.2.1)` owns severity, remediation Service Level Agreements (`SLA`s), waivers, and Governance Records. `G01 (v2.0.0)` owns workflow and roles. `H01 (v2.0.0)` owns automated continuous integration (`CI`) gates. `G03` owns `§5.1` activity routing and `§5.2`–`§5.11` Inspections and must not contradict them.
- **Version-pinned citations.** Every external standard reference in a normative artifact or inspection report uses `[CODE] (vMAJOR.MINOR.ERRATA) §[Clause]` per `A02 (v4.0.0) §5.7.2`.
- **Protected and Finalized areas.** `DESIGN.md §5` and `ARCHITECTURE.md §5` files change only with explicit **Protected-Area Authorization** from the Repository Owner (`G03 §5.7.4`), distinct from `H02 §4` *Owner Authorization* for *Restricted Actions*.
- **No version suffixes** in active controlled filenames (`A02 (v4.0.0) §5.4.5`). Register sync on the same calendar date (`A01 (v3.0.0) §5.8.1`).
- **Verification is mandatory.** `make check` in `standards-design`; `npm run check` in `standards-pageworks`; manual keyboard and screen-reader spot check per `H01 (v2.0.0) §5.8.1` for deployed `R1`/`R2` UI changes.
- **Do not re-measure.** The 2026-12-07 Pageworks findings are consumed as recorded.

---

## Review Focus

Reviewers of this plan should verify:

1. **No parallel severity scale:** Every non-conformity resolves cleanly to `A04` (`Critical`/`Major`/`Minor`) while `G03` `Priority` governs release gating and `Observations` remain trackable via `Status`.
2. **No circular approval deadlock:** Both Draft Pilots (Tasks 3 and 4) run on `Draft` `G03` (`draft_pilot: true`) *before* `G03` promotion (Task 5), while Pageworks code fixes (Tasks 7–8) can proceed immediately under `G01`/`H01`.
3. **Strict one-concern PR discipline:** Every bundled finding in Task 8 is separated cleanly so no PR mixes unrelated UI components or concerns, and neither `F-09` nor `ConfirmDialog.tsx` is omitted.
4. **Accurate WCAG vs. Irvantri boundaries:** Automated assertions in Task 7 and acceptance criteria in Task 8 distinguish WCAG 2.2 exceptions (`1.4.10` two-dimensional reflow, `2.5.8` spacing/inline targets) from stricter Irvantri design rules (`D02`, `B04`, `D03`).

---

## Phase 0 — Decision (Done)

### Task 1: Owner Decision & Architecture Decision Record (`standards-pageworks`)

**Objective.** Record the decision to standardize quality-assessment vocabulary and cross-product inspections, capturing O-1 through O-6.

**Files.**
- New: `standards-pageworks/docs/adr/0023-standardize-inspection-audit-review.md`
- Edit: `standards-pageworks/docs/adr/README.md`

**Acceptance criteria.**
- ADR `0023` records O-1 to O-6, `G03` narrowed scope, Subject Profiles, planned `A04` alignment, `tools/product-inspections.json` cadence tracking, and two Draft Pilots prior to approval.
- `npm run check:static` reports zero `[doc-adr]` or `[doc-stale]` failures.

---

## Phase 1 — Draft Normative Artifacts (Done, `Draft`)

### Task 2: Draft `G03`, `TPL-G03-01`, and `REC-A04-044` (`standards-design`)

**Objective.** Author the cross-product `G03` standard (`Draft` `v0.1.0`), report template `TPL-G03-01` (`Planned`), and Owner decision record `REC-A04-044` (`Approved`) in `standards-design`.

**Files.**
- New: `standards-design/01_Standards/G_Processes-and-Delivery/G03_Inspection-Audit-and-Review.md`
- New: `standards-design/03_Templates/TPL-G03-01_Inspection-Report-Template.md`
- New: `standards-design/05_Records/REC-A04-044_Inspection-Audit-and-Review-Standardization-Decision.md`
- Edit: `standards-design/Library-Index.md`, `standards-design/README.md`, `standards-design/04_Publications/PUB-02_Company-Overview.md`, `standards-design/04_Publications/PUB-03_AI-Design-System-Context.md`
- Edit: `standards-design/tools/build_readme.py` and `standards-design/tools/tests/test_release_tools.py`

**Steps.**
1. Author `G03` (`Draft` `v0.1.0`, `en-US`) covering `§5.1` five-activity routing and `§5.2`–`§5.11` cross-product Inspections across Subject Profiles, checks `G03-C1`–`G03-C12`.
2. Author `TPL-G03-01` (`Planned`) with YAML Ain't Markup Language (`YAML`) frontmatter, ten numbered sections (`§1` Metadata through `§10` Review Date), the 18-field schema, and `§5.2` compact `Advisory` table.
3. Author `REC-A04-044` (related standards `A01,A02,A04,C01,C02,C04,G01,G02,G03,H01,H02`) and update `Library-Index.md` (`v2.5.0`) + `PUB-02`/`PUB-03` manifests.
4. Update `tools/build_readme.py` so `Draft` standards are excluded from the binding count (`27`) and noted separately (``; `G03` `Draft` ``), add unit test coverage, regenerate `README.md`, and run `make check`.

**Acceptance criteria.**
- `make check` passes (ruff, mypy, unit tests, PDF test, drift guards, and 15/15 library checks).
- Zero British spellings or mis-cited `H01 §5.6.1` workflow references remain in `G03`, `TPL-G03-01`, or `REC-A04-044`.

---

## Phase 2 — Two Draft Pilots (Non-Binding, While `G03` Is `Draft`)

### Task 3: Draft Pilot 1 — Conform the 2026-12-07 Pageworks Inspection (`standards-pageworks`)

**Objective.** Restructure the 2026-12-07 UI/UX inspection report as an explicitly marked informative **Draft Pilot** of `TPL-G03-01` (`draft_pilot: true` per `A01 §5.4.2`) to validate the template, 18-field schema, tiered `Advisory` summary table, and Priority mapping on real UI evidence without re-measurement.

**Files.**
- Edit: `standards-pageworks/docs/audits/2026-12-07-ui-ux-inspection-report.md` (keep path)

**Steps.**
1. Add `YAML` frontmatter with `draft_pilot: true`, `subject_profile: repository`, `subject_type: Product`, and populate `§1` Metadata (Inspector, Inspection Reviewer, Approver, Inspection cadence, Scope in/out).
2. Expand `§2` Method (tools/versions, sampling strategy and limitations, evaluator expertise, user participation note) and `§3` Criteria Catalog with version-pinned citations (`A02 §5.7.2`), labeling `G03 (v0.1.0)` explicitly as `Informative (Draft Pilot)`.
3. Populate `§4` Summary with deterministic Release Recommendation (`G03 §5.11.4`).
4. Recast `F-01`–`F-11` and `§2`–`§4` findings using the `specs/` §7.2 mapping (`P0` → `Blocking`, `P1` → `Required`, `F-10` explicitly reclassified to `Blocking` for inaccessible primary keyboard operation) with all 18 fields in `§5.1` and `Advisory` observations in `§5.2`, using the Pageworks pilot taxonomy. Remove all `P0`–`P3` labels from active classification fields (preserve historical provenance note only if needed).
5. Populate `§6` Protected & Finalized Areas (including `ConfirmDialog.tsx`, `CustomSelect.tsx`, `StatusBadge.tsx`, `WorkspaceLaunchpadHeader.tsx`, `WorkspaceLibraryTable.tsx`, `PresentationOutlineRail.tsx`), `§7` Remediation Plan (`R1.1`–`R6.3`), `§8` Automation Gaps (`T1`–`T6`), `§9` Closure Log (all `Open`), and `§10` Review Date.

**Acceptance criteria.**
- Report satisfies `TPL-G03-01` structure cleanly with valid Markdown tables and zero altered measurements.
- `draft_pilot: true` and `G03 (v0.1.0)` informative status are clearly labeled (`A01 §5.4.2`).
- `npm run check` passes.

**Risk class.** `R0` (docs).

### Task 4: Draft Pilot 2 — Non-UI Subject Proof (`PUB-05`)

**Objective.** Execute a second `Draft` pilot inspection (`draft_pilot: true`) on a pure non-UI subject—`standards-design/04_Publications/PUB-05_AI-Assisted-Development-Adoption-Guide.md`—proving `G03` and `TPL-G03-01` generalize across non-UI offerings without UI, viewport, or `e2e` assumptions.

**Files.**
- New: `standards-pageworks/docs/superpowers/pilots/2026-12-07-pub-05-draft-pilot-inspection-report.md` *(held outside the controlled `standards-design` tree per `A01 §5.9.4` while `G03` is `Draft`, converting into `standards-design/05_Records/REC-G03-001` upon Task 5 promotion)*

**Steps.**
1. Define a non-UI publication/documentation defect taxonomy (`Manifest & Citation Integrity`, `Verbal & Formatting Compliance`, `Normative Accuracy & Adopter Safety`, `Completeness & Alignment`).
2. Inspect `PUB-05` (`v1.1.1`) against `A01`, `A02`, `A04`, `C01`, `C02`, `C04`, `E02`, `G01`, `G02`, `H01`, and `H02` using `TPL-G03-01` (`Subject Profile: Authoring Repository`, `Subject Type: Publication`, `draft_pilot: true`), explicitly marking browser/UI/`e2e` fields `N/A` in `§2` Method with rationale.
3. Record any template friction or tooling defects discovered during the non-UI pilot for Task 5 refinement (captured 3 items: `tools/build_readme.py` multi-prefix `REC-` range bug, `TPL-G03-01` `A04 §5.5.1` header alignment note for `05_Records/`, and `A01 §5.9.4` Draft Pilot boundary).

**Acceptance criteria.**
- Complete `TPL-G03-01` inspection report for `PUB-05` with zero UI-only criteria or terminology forced into mandatory fields.
- Identified template or clause adjustments documented for Task 5.
- `make check` in `standards-design` and `npm run check` in `standards-pageworks` pass.

**Risk class.** `R0` while held as a working Draft Pilot in `standards-pageworks/docs/superpowers/pilots/` (`R2` when registered in `standards-design/05_Records/` and `Library-Index.md` in Task 5).

---

## Phase 3 — Approval Wave & Library Alignment (`standards-design`)

### Task 5: Promote `G03` `v1.0.0`, `TPL-G03-01`, `A04` Alignment & Cadence Tooling (`standards-design`)

**Objective.** Incorporate lessons from Draft Pilots 1 and 2, promote `G03` and `TPL-G03-01` to binding `Approved` status alongside the targeted `A04` alignment and cadence tooling, and publish `G03` adoption guidance in `PUB-05`.

**Files.**
- Edit: `standards-design/01_Standards/G_Processes-and-Delivery/G03_Inspection-Audit-and-Review.md` (`v0.1.0` → `v1.0.0` `Approved`, set `Effective Date`, `Next Review`, and `2.3 Conformance Date`)
- Edit: `standards-design/03_Templates/TPL-G03-01_Inspection-Report-Template.md` (`G03 (v1.0)`, `Approved`; add `A04 §5.5.1` header mapping note for `Authoring Repository` `05_Records/REC-G03-` files per Draft Pilot 2)
- Edit: `standards-design/01_Standards/A_Governance/A04_Compliance-and-Exceptions.md` (targeted `MINOR` alignment on `§5.2.1`–`§5.2.3` routine product-local inspection finding storage and `§5.4.1` newly introduced vs. pre-existing periodic product-inspection `Major` SLA gating)
- Edit: `standards-design/03_Templates/TPL-G01-01_Agents-Playbook-Skeleton.md` (add `Inspection cadence` field to Conformance block)
- Edit: `standards-design/04_Publications/PUB-05_AI-Assisted-Development-Adoption-Guide.md` (add `G03` three-step adoption section, keeping step-by-step adoption guidance in `PUB-` per `A01 §2.2`, rather than adding a `TPL-G03-02` template; address `SD-INSP-20261207-F01`–`F05`, `O01`–`O02` from Draft Pilot 2)
- New: `standards-design/tools/product-inspections.json` (central cadence and baseline manifest)
- Edit: `standards-design/tools/build_readme.py` and `standards-design/tools/tests/test_release_tools.py` (fix multi-prefix `REC-` range formatting before registering `REC-G03-001` per Draft Pilot 2)
- Edit: `standards-design/tools/library_checks.py` (extend `pub-manifest` to cross-check `Library-Index.md` versions and internal `PUB-` manifest tables per Draft Pilot 2 `SD-INSP-20261207-F01`)
- Edit: `standards-design/tools/governance_watch.py` and `standards-design/tools/tests/test_governance_watch.py` (read `tools/product-inspections.json` and flag overdue product inspections)
- Edit: `standards-design/AGENTS.md` (add `G03 (v1.0.0)` and `Inspection cadence` to Conformance block), `Library-Index.md`, `README.md`, and affected `PUB-` manifests
- New: `standards-design/05_Records/REC-A04-NNN_G03-Promotion-Pre-Release-Gate.md` + `standards-design/05_Records/REC-G03-001_PUB-05-Baseline-Inspection.md` + baseline registrations in `Library-Index.md` §7; align the next library consistency review (`Audit`) to `G03 §5.1` vocabulary

**Acceptance criteria.**
- `make check` passes cleanly (15/15 library checks, unit tests, lint, mypy, drift guards).
- Both Pilot 1 and Pilot 2 reports can transition from `draft_pilot: true` to conforming baselines citing `G03 (v1.0.0)`.
- `governance_watch.py` unit tests confirm overdue product inspections in `tools/product-inspections.json` are flagged.

**Risk class.** `R2` (standards, `tools/`, `AGENTS.md`, `Library-Index.md`). Owner approval required.

---

## Phase 4 — Product Conformance, Automation Convergence & Remediation (`standards-pageworks`)

> **Execution note:** Tasks 7 and 8 implement product code fixes and CI checks governed by `G01` and `H01` and **do not need to wait on `G03` promotion (Task 5)** to begin. Only Task 6 (binding `G03 (v1.0.0)` conformance declaration and `G03` baseline registration) waits on Task 5.

### Task 6: Declare Cadence, Update Baseline & Add Product Skill (`standards-pageworks`)

**Objective.** Record `G03 (v1.0.0)` conformance, declare Pageworks' inspection cadence, flip Pilot 1 from `draft_pilot: true` to a conforming baseline, register it in `standards-design/tools/product-inspections.json`, and ship a repo skill for repeatable reporting.

**Files.**
- Edit: `standards-pageworks/docs/audits/2026-12-07-ui-ux-inspection-report.md` (update `draft_pilot: false`, cite `G03 (v1.0.0)`)
- Edit: `standards-pageworks/AGENTS.md` (Conformance block: add `G03 (v1.0.0)`, `Inspection cadence: annually`, and pointer to pilot baseline)
- Edit: `standards-pageworks/ARCHITECTURE.md` (document `docs/audits/` convention, `TPL-G03-01`, and Pageworks' 10-class UI defect taxonomy)
- New: `standards-pageworks/.agents/skills/inspection-report/SKILL.md` and mirrored `.claude/skills/` copy (via `npm run sync:skills`)
- Edit: `standards-design/tools/product-inspections.json` (register `haryirfantri/standards-pageworks` annual cadence and `2026-12-07` baseline)

**Acceptance criteria.**
- `npm run check` (`check:static -- --check-dist`, `[doc-size]`, `[doc-stale]`, `sync:skills --check`) passes with `AGENTS.md` ≤ 150 lines.
- `standards-design` `governance_watch.py` and `make check` recognize `standards-pageworks`' registered cadence.

**Risk class.** `R2` (`AGENTS.md`, `.agents/`, `.claude/`). Owner review required.

### Task 7: Close the Automation Gaps (`standards-pageworks`)

**Objective.** Convert deterministic findings into `PR`-blocking `CI` checks (`G03 §5.10`, `H01 §5.6.1`).

**Files.**
- Edit: `standards-pageworks/scripts/check-static.mjs`
- Edit: `standards-pageworks/scripts/e2e/verify-pageworks.mjs`
- Edit: `standards-pageworks/src/index.css` (only if a check needs a token export)
- New: `standards-pageworks/scripts/baselines/grid-spacing.json` (shrinking baseline for pre-existing `4 px` grid violations)

**Steps.**
1. **T1 — Token resolution check (replaces `[tailwind-invalid]` denylist).** Resolve every spacing utility in `src/` against `--spacing-space-*` tokens in `src/index.css`; fail immediately on unresolved utilities (zero baseline allowed; closes F-01 class).
2. **T2 — `4 px` grid conformance ratchet.** Flag spacing values off the `4 px` grid (`B04 (v1.3.0) §5.1.1`) using `standards-pageworks/scripts/baselines/grid-spacing.json` so pre-existing violations are grandfathered only while shrinking.
3. **T3 — Theme contrast check.** Verify Light, Irvantri, and Dark custom property pairs in `src/styles/irvantri-tokens.css` and `src/index.css` (with explicit baseline if pre-existing violations remain; closes F-09 class).
4. **T4 — `320 px` compact-viewport reflow check.** Extend `scripts/e2e/verify-pageworks.mjs` to `320 px` over key routes, checking Irvantri `D02 §5.1.2` zero-overflow/no-clipped-primary-control criteria while explicitly documenting WCAG 2.2 `1.4.10` two-dimensional layout exceptions (such as A4/`16:9` sheet canvases or data tables inside scroll containers).
5. **T5 — Dialog focus-trap assertion.** Assert `Tab` containment and trigger focus restoration on `AssetInspectDialog` (zero baseline; closes F-10 class).
6. **T6 — Nomenclature guard extension.** Extend `RETIRED_UI_TERMS` in `scripts/check-static.mjs` with the pilot report's `§4B` findings (`16:9 Deck`, `A4 Document`, `Front`, `Back`, `Cover and metadata`, `Clauses & Tables`, `Insert Table`, `Open Export`, `Cross-ref`, `Landscape table ({landscape})`).

**Acceptance criteria.**
- Synthetic regressions of F-01, F-09, and F-10 fail `verify` or `e2e`; current baseline passes.
- T2/T3 ratchets cannot increase their grandfathered count; T1/T5 enforce zero violations.
- Every check runs in a `PR`-blocking `verify` or `e2e` workflow, never a scheduled job (`H01 (v2.0.0) §5.6.1`).
- `npm run check` passes cleanly.

**Risk class.** `R2` (`scripts/`, `src/styles/irvantri-tokens.css`). Owner review required.

### Task 8: Execute the One-Concern Remediation Stream (`standards-pageworks`)

**Objective.** Remediate all 11 high-priority defects (`F-01`–`F-11`, including `F-09`), the `§2`–`§4` sizing/nomenclature/dead-code clusters, and the protected/finalized findings (including `ConfirmDialog.tsx`) as strict one-concern `PR`s under `G01 (v2.0.0) §5.5`.

**Structure.** Fourteen scoped one-concern `PR`s:

| Plan PR | Closes | Scope & Files | Risk class | Protected-Area Auth (`G03 §5.7.4`) | Manual check (`H01 §5.8.1`) | Acceptance criteria (observable outcome) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `R1.1` | `F-01` | Replace `gap-space-1.5` / `px-space-2.5` in `WorkbenchSidebar.tsx` & `WorkbenchPreflightPanel.tsx` | `R1` | No | Yes (UI `R1`) | Zero Tailwind spacing utilities compile to `0 px`; `T1` passes |
| `R1.2` | `F-06` | Replace root `h-screen` with `flex-1 min-h-0` in `WorkspaceHome.tsx`, `DocumentEditor.tsx`, `PresentationEditor.tsx` | `R1` | No | Yes (UI `R1`) | Active viewports show full bottom footer without clipping when storage alert renders |
| `R1.3` | `F-08` | Fix hover action `pr-*` clearance & `8 px` probe under-measurement in `DocumentAssetsPanel.tsx` & `WorkbenchSidebar.tsx` | `R1` | No | Yes (UI `R1`) | Hovered/focused action bars do not overlap labels; inline toggle probe matches rendered width |
| `R1.4` | `F-09` | Add `--lp-outline-hero` override in `.dark .pw-lp` (`src/index.css`) | `R1` | No | Yes (UI `R1`) | Dark mode `Import folio` button border passes contrast pair check (`T3`) |
| `R2.1` | `F-03` | Keep `#btn-slash-trigger` inside `<main>` on `< 640 px` (`DocumentEditor.tsx`, `DocumentSectionPanels.tsx`) | `R1` | No | Yes (UI `R1`) | Prose `+` trigger is 100% inside viewport (`x ≥ 0`) at `390×844` and `320×640` |
| `R2.2` | `F-04` | Remove `mx-1 sm:mx-9` & `flex-1` void in `DocumentCoverPanel.tsx` / `DocumentStructuredPanels.tsx`; add `< 768 px` card reflow | `R1` | No | Yes (UI `R1`) | `Revision History` & `Distribution List` columns fit at `1440 px` without clipping and reflow to cards `< 768 px` |
| `R3.1` | `F-07` | Allow compact stage header wrap in `A4PreviewPane.tsx` & `PresentationEditor.tsx` preview drawer | `R1` | No | Yes (UI `R1`) | `Page 4 of 7` renders untruncated and `<`/`>` buttons meet target size in `390×844` drawer |
| `R3.2` | `F-10` | Wire `htmlFor`/`id` in `PresentationEditor.tsx`; migrate `AssetInspectDialog.tsx` to `<dialog>.showModal()`; restore `FOCUS_RING` on inline rename inputs | `R1` | No | Yes (UI `R1`) | All 8 fields labeled (`axe-core` clean); dialog traps `Tab` and returns focus (`T5`); rename inputs show solid 2 px focus ring |
| `R3.3` | `F-11` | Restore `56 px` divided left rail & persistent `Updated` footer across tabs; add sticky bottom `Add slide` CTA in `PresentationOutlineRail.tsx` | `R2` (protected) | **Yes** (`PresentationOutlineRail.tsx`) | Yes (UI `R2` + preview) | Left/right rails (`56 px` + border + `48 px` footer) match parity; `Add slide` CTA matches `Add section` |
| `R4` | `§3A`–`D` sizing & grid clusters | Bring controls up to Irvantri `30/36/44 px` & WCAG 2.2 `2.5.8` (`24×24 px` noting spacing/inline exceptions); enforce `≥ 12 px` `< 768 px` separation; eliminate off-grid utilities | `R1` | No | Yes (UI `R1`) | Zero non-exempt `< 24 px` / `< 44 px` mobile controls; `≥ 12 px` mobile separation; `T2` ratchet shrinks |
| `R5` | `§4B`–`D` nomenclature & cleanup | Make `⌘K`/`Ctrl K` OS-aware; remove retired terms (`T6`); move non-code UI out of `font-code`; delete/archive dead `CommandPaletteDialog.tsx` & `DocumentSectionChecks.tsx`; update `responsiveControl.ts` docstrings | `R0`/`R1` | No | Yes if UI changes | `T6` passes with zero retired strings in `src/`; zero `font-code` on counters; orphaned modules removed |
| `R6.1` | `F-02` | Fix `320 px` hero CTA overhang, scrolled `Topbar` search compression, mobile selection strip wrap, and Actions cell overflow in `WorkspaceLaunchpadHeader.tsx` & `WorkspaceLibraryTable.tsx` | `R2` (protected) | **Yes** (Protected Working Area) | Yes (UI `R2` + preview) | Zero horizontal overflow or clipped primary controls at `320×640` (`T4`) |
| `R6.2` | `F-05` | Expand `CustomSelect.tsx` `max-h-64` height so all 7 options fit cleanly | `R2` (finalized) | **Yes** (Finalized UI Area) | Yes (UI `R2` + preview) | `All statuses` dropdown renders all 7 `C02` options including `Deprecated` without vertical clipping |
| `R6.3` | `ConfirmDialog` (`§5`) | Add `w-[calc(100%-2rem)]` mobile horizontal margin and align icon container sizing in `ConfirmDialog.tsx` | `R2` (finalized) | **Yes** (Finalized UI Area) | Yes (UI `R2` + preview) | `ConfirmDialog` maintains `16 px` horizontal viewport margin at `390×844` and `320×640` |

**Steps.**
1. Open one GitHub issue per `PR` (`R1.1`–`R6.3`) before branching `<type>/<issue#>-<slug>`.
2. For protected/finalized `PR`s (`R3.3`, `R6.1`, `R6.2`, `R6.3`), obtain and record written **Protected-Area Authorization** from the Repository Owner first and cite it in the issue, `PR` body, and report field 15.
3. Run `npm run check` locally (`tsc`, unit tests, build, `check:static -- --check-dist`), run `scripts/e2e/verify-pageworks.mjs` where UI/e2e applies, and perform and record the **mandatory `H01 (v2.0.0) §5.8.1` manual keyboard and screen-reader spot check** (plus `G01 §5.3.4` Preview Deployment check for `R2` UI `PR`s) in every UI `PR` body.
4. Update the pilot report's Closure Log (`§9`) with objective criterion + measurement evidence (`G03 §5.6.4`) and update `Status` to `Closed` only after independent Inspection Reviewer/Approver confirmation (`G03 §5.7.5`).

**Acceptance criteria.**
- Every `PR` addresses strictly its single concern; `npm run check` and `H01 §5.8.1` spot checks pass and are recorded in the `PR` body.
- All 11 high-priority findings (`F-01`–`F-11`, including `F-09`), clusters, and `ConfirmDialog.tsx` carry verified closure evidence in `§9` Closure Log.
- Protected/finalized `PR`s carry recorded **Protected-Area Authorization**.

---

## Cross-Phase Risk Register

| ID | Risk | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| RK-1 | A new CI check fails on pre-existing baseline and blocks unrelated PRs | Severe — blocks delivery | `T2` and `T3` land with shrinking baselines; `T1` and `T5` enforce zero violations immediately on fixed surfaces (`G03 §5.10.5`) |
| RK-2 | Two severity scales compete (`A04` tiers vs. `G03` priority) | High — governance ambiguity | `G03 §5.5.6` mapping and targeted `A04` alignment in Task 5 make precedence and gating unambiguous |
| RK-3 | Protected-Area Authorization stalls `R3.3` or `R6.1`–`R6.3` | High — findings stay open | Obtain written Protected-Area Authorization per PR up front in Task 8 Step 2 |
| RK-4 | Non-UI second adopter exposes hidden UI assumptions in `G03` | Medium — late churn | Run Draft Pilot 2 (`PUB-05`, Task 4) *before* `G03 v1.0.0` promotion (Task 5) |
| RK-5 | Cross-repo cadence watcher fails without cross-repo GitHub tokens | Medium — silent drift | Central manifest `standards-design/tools/product-inspections.json` keeps `governance_watch.py` local and read-only (`H01 §5.2.2`) |
| RK-6 | Re-measurement creep during Task 3 restructuring | Medium — unbounded scope | Task 3 consumes 2026-12-07 measurements as-is and sets `draft_pilot: true` |

---

## Self-Review Checklist (Spec Coverage)

| Design section | Plan task | Covered |
| :--- | :--- | :--- |
| `§6.1` Five-activity vocabulary and routing | Task 2 (`G03 §5.1`), Task 5 (`Audit` alignment) | Yes |
| `§6.2` Finding classification, Priority, Severity, Release Recommendation matrix | Task 2 (`G03 §5.5`, `§5.11.4`), Task 3, Task 5 (`A04` alignment) | Yes |
| `§6.3` Subject-owned defect classes | Task 2 (`G03 §5.5.4`), Task 3 (UI), Task 4 (`PUB-05` non-UI) | Yes |
| `§6.4` Evidence grades (`Measured` / `Judgment`) | Task 2 (`G03 §5.6`), Task 3, Task 4 | Yes |
| `§6.5` 18-field schema & `§5.5.8` tiered recording | Task 2 (`TPL-G03-01`), Task 3, Task 4 | Yes |
| `§6.6` `YAML`-fronted 10-section report structure | Task 2 (`TPL-G03-01`), Task 3, Task 4 | Yes |
| `§6.7` Roles & Protected-Area Authorization | Task 1 (`ADR 0023`), Task 2 (`G03 §5.7`), Task 8 | Yes |
| `§6.8` Triggers and cadence (`AGENTS.md` + `product-inspections.json`) | Task 2 (`G03 §5.2`), Task 5 (`TPL-G01-01`, `governance_watch.py`), Task 6 | Yes |
| `§6.9` Subject Profiles, locations, rollup registration | Task 2 (`G03 §2.1`, `§5.8`), Task 5, Task 6 | Yes |
| `§6.10` Automation convergence (`H01 §5.6.1`) | Task 2 (`G03 §5.10`), Task 7 | Yes |
| `§6.11` Remediation planning & `H01 §5.8.1` manual verification | Task 2 (`G03 §5.9`), Task 8 | Yes |
| `§6.12` Draft Pilot sequence prior to `v1.0.0` | Tasks 3, 4, and 5 | Yes |
| `§7.1`–`§7.2` Worked UI pilot mapping (`R1.1`–`R6.3` incl. `F-09` & `ConfirmDialog`) | Task 3, Task 8 | Yes |
