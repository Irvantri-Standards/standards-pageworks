---
template: TPL-G03-01
governed_by: G03 (v1.0)
inspection_id: "PW-INSP-20261216-01"
activity: Inspection
subject_type: Product
subject_profile: repository
date: "2026-12-16"
status: Closed
inspected_ref: "5370befa4c5236036cdce9fa3c8fe098252de9cf"
inspector: "Claude (Code / Web) (Batches 01-17) / Antigravity (Batches 18-21, ADR 0041)"
inspection_reviewer: Hary Irfantri
approver: Hary Irfantri
cadence: annually
next_review: "2027-12-16"
release_recommendation: Proceed
draft_pilot: false
---

# Standards Pageworks Pilot 1 Targeted Inspection (`PAGEWORKS-PILOT1-200`) — Inspection Report

## 1. Metadata

| Field | Value |
| :--- | :--- |
| **Inspection ID** | `PW-INSP-20261216-01` (Run `PAGEWORKS-PILOT1-200`) |
| **Activity** | `Inspection` |
| **Subject Profile** | `Repository-Backed` |
| **Subject Type** | `Product` |
| **Subjects** | **Standards Pageworks** (`Irvantri-Standards/standards-pageworks`) targeted Pilot 1 tranche (`562` frozen rows across Workspace, Document Editor, Presentation Editor, Preflight/PDF export, types, utilities, and CI/manifest gates) |
| **Date** | `2026-12-16` |
| **Status** | `Closed` (all `5` Pilot 1 findings closed on `2026-12-16` with independent `G03 §5.7.5` closure evidence from `PAGEWORKS-PILOT1-RERUN-10` on `9152a50`, PR `#311` / `fb69c28`) |
| **Inspected commit / version** | `5370befa4c5236036cdce9fa3c8fe098252de9cf` (frozen Pilot 1 subject); independent closure re-run on `9152a50bf677cff0d19a719b69946ec4f17f0723` (`fb69c28`) |
| **Inspector** | `Claude (Code / Web)` (Batches `01–17`, `282` rows) and `Antigravity` (Batches `18–21`, `280` rows, appointed under [ADR 0041](../adr/0041-pilot1-antigravity-execution-and-decisions.md); frozen ledger principal `claude-pageworks-200-inspector` preserved for scope digest `8cef6dd0…`) |
| **Inspection Reviewer** | Hary Irfantri (`owner-pageworks-200-reviewer`, per [ADR 0030](../adr/0030-pilot1-freeze-roles-follow-self-re-review.md) and `G03 §5.7.6`) |
| **Approver** | Hary Irfantri (`haryirfantri`, Repository Owner) |
| **Inspection cadence** | `annually` (declared in `AGENTS.md` Conformance block; registered in `standards-design/08_Tools/product-inspections.json`) |
| **Next review** | `2027-12-16` |
| **Draft pilot** | `false` — conforming targeted inspection under `G03 (v1.1.0)`, `ADR 0024`, `ADR 0026`, `ADR 0030`, and `ADR 0041` (`Irvantri-Standards/standards-pageworks#200`) |
| **Scope in** | `562` applicable rows (`227` mandatory, `335` non-mandatory) frozen at scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf`: `X02` export (`17`), PDF geometry/finish (`21`), export/Preflight components (`21`), `R01` labels/keyboard (`15`), `S07` dialogs/search/focus/select (`44`), `X01` body/deck/structure/cover/fixture/gate rules (`128`), `C04` offline/cache-update/provenance (`10`), `S01`–`S03` runtime/storage/import (`25`), CI/static/E2E gates (`2`), scripts/workflow/manifest (`18`), `src/types/pageworks.ts` (`19`), `src/utils/*` contracts (`44`), and `src/utils/*.test.ts` unit-test assertions (`198`) |
| **Scope out** | Remaining `2,460` applicable non-selected rows from the `3,022`-row reviewed baseline (`PR #198`, all listed in `outsideTrancheDefinitions`) plus `25` not-applicable rows; live screen-reader assistive-technology sessions (`H01 §5.8.1`); non-Chromium rendering engines |

## 2. Method

* **Subjects inspected:** Frozen Pageworks commit `5370befa4c5236036cdce9fa3c8fe098252de9cf` built in isolated detached worktrees with `dist/build-info.json` manifest verification; independent post-fix closure re-run (`PAGEWORKS-PILOT1-RERUN-10`, `#310` / `#311`) executed on pinned `main` commit `9152a50bf677cff0d19a719b69946ec4f17f0723` (`dist/build-info.json` SHA-256 `10541204a8706a47ca03c9c86f3204b44ab58d470c6963bc50aefc22d4b0810c`).
* **Applicable environments:** Viewports `1440×900`, `768×1024`, `640×844`, `639×844`, `480×640`, `479×640`, `390×844`, `360×640`, `359×640`, and `320×844`; themes `Light`, `Irvantri`, and `Dark`; keyboard and pointer input; offline Service Worker reload and cache-update transition; A4 Digital/Press and 16:9 Deck PDF export.
* **Interfaces and states:** Workspace Home (`Launchpad`, `Folios`, `Figures`, sticky search, import/export, status/format/sort selects), `DocumentEditor` (`Cover`, `Outline`, `Structured Panels`, `Preflight`, `Export`, gutter slash trigger, `Figure manager`, skip link), `PresentationEditor` (`Deck` metadata, `Slide` editor, `Preflight`, `Export`, skip link), pure utility modules (`src/utils/*.ts`), type contracts (`src/types/pageworks.ts`), and repository verification scripts.
* **Samples and fixtures:** `61` pinned synthetic fixtures from `docs/audits/framework/pilot1-freeze-package/fixtures/` and `pilot1-*-inputs/` (`workspace-roundtrip.pageworks.json`, `approved-document.pageworks.json`, `approved-deck.pageworks.json`, paired trigger/control preflight fixtures, `t4-synthetic-folio-1..6.md`, and synthetic HTML/JSON/UTF-8 import inputs). Zero personal or production data.
* **Tools and versions:**
  * Batches `01–17` (`Claude (Code / Web)`): Linux x86_64, `Node v22.24.0`, `tsx 4.23.15`, `pdf-lib 1.17.1`, headless Chromium `156.0.8078.79` via Playwright, `axe-core 4.14.1` (Batch 17 isolated install).
  * Batches `18–21` & `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, disclosed per `ADR 0026 E5` & `ADR 0041`): Windows x64 (`win32 x64`), checksum-verified `Node v22.24.0`, pinned `bun@1.4.5`, locked `tsx 4.23.15`, `pdf-lib 1.17.1`, and headless Chrome `159.0.8154.58` via `playwright-core`.
  * Contract validation: exact `Python 3.13.17` (`jsonschema 4.26.0`, `attrs 26.1.0`, `jsonschema-specifications 2025.9.1`, `referencing 0.37.0`, `rpds-py 2026.9.1`), running `scripts/inspection/validate.py --mode finalized` with `0` diagnostics.
* **Sampling strategy and limitations:**
  * Exhaustive execution of all `562 / 562` targeted Pilot 1 rows (`551 Pass`, `10 Fail`, `1 Blocked`, `0 Pending`).
  * `C04-provenance:a` (`mandatory: true`, `criticality: high`) is recorded honestly as `Blocked` because frozen subject `5370befa` was a docs/audit-only commit outside `.github/workflows/live-smoke.yml` push paths, so no live-smoke run existed for `5370befa`. Under `ADR 0041` Decision 3, the Repository Owner accepted CI `verify` run `48742284034` plus local `dist/build-info.json` and git-path proof as an ADR 0026 evidence-gap disposition without re-freezing. Under `scripts/inspection/semantics.py`, a mandatory high-criticality `Blocked` row sets the `0.2.0-pilot` schema field `finalization.assurance` to `Insufficient` (explained verbatim in `assuranceRationale`).
  * Single browser engine family (Chromium/Chrome); no live screen-reader assistive-technology user sessions (`H01 §5.8.1`).
  * Execution evidence (`48` synthetic files across Batches `01–21`) is stored in the Repository Owner's private owner-only Google Drive store (`inheritedPermissionsDisabled: true`, zero sharing links) with exact SHA-256 verification and `90`-day retention trial per `standards-pageworks#172` (through `2027-03-11`).
* **Evaluator expertise:** Automated browser/DOM, PDF-box, preflight-engine, TypeScript, and unit-test inspection executed by AI Inspectors (`Claude (Code / Web)` and `Antigravity`), with independent post-fix closure execution by `Antigravity` (`G03 §5.7.5`) and final review/approval by Repository Owner (`Hary Irfantri`).
* **Profile clauses marked N/A:** None — `standards-pageworks` is in the `Repository-Backed` and `Deployed-App` profiles; all `G03 (v1.1.0)` clauses apply.

## 3. Criteria Catalog

| Criterion source | Version | Normative status | Scope of application |
| :--- | :--- | :--- | :--- |
| `A04` | `v1.3.0` | `Approved` | Severity tiers (`§5.2.1`), objective closure evidence (`§5.2.3`), waivers (`§5.4`) |
| `B02` | `v2.3.0` | `Approved` | Semantic color pairings and Dark surface contrast (`§5.7`) |
| `B04` | `v1.3.0` | `Approved` | `4 px` spacing grid (`§5.1.1`) and compact layout spacing (`§5.1.5`) |
| `C02` | `v1.4.0` | `Approved` | Controlled document status & nomenclature rules (`§5.4.1`, `§5.5`) |
| `D02` | `v2.1.0` | `Approved` | `320 px` reflow floor (`§5.1.2`), skip links (`§5.1.3`), shell chrome parity (`§5.4.1`) |
| `D03` | `v2.2.0` | `Approved` | Label associations (`§5.2.1`), custom listbox keyboard contract (`§5.2.6`), dialogs (`§5.6.1`) |
| `D04` | `v2.0.0` | `Approved` | Keyboard accessibility (`§5.2.1`) and solid `2 px` `:focus-visible` outlines (`§5.2.4`) |
| `D05` | `v1.1.0` | `Approved` | Generated output and export integrity |
| `E01` | `v2.7.1` | `Approved` | Formal A4 document layout, cover rules, page geometry (`±0.5 mm` tolerance, `§5.4.5`) |
| `E03` | `v2.1.0` | `Approved` | Print/Press PDF bleed (`3 mm`), crop marks, MediaBox/TrimBox geometry (`ADR 0026`, `OWNER-DECISIONS.md`) |
| `E04` | `v2.1.0` | `Approved` | 16:9 Presentation layout, headline/line/footer preflight rules (`§5.2.1`–`§5.2.4`) |
| `E05` | `v2.0.0` | `Approved` | Document body elements, table blank-cell (`§5.4.5`), table `Source:` (`§5.4.6`), Sign-Off Block (`§5.5.7`) |
| `G01` | `v4.3.0` | `Approved` | Workflow, attribution, Risk Classes, repository-first delivery (`§5.5.11`), self-re-review (`§5.5.9`) |
| `G02` | `v2.0.0` | `Approved` | Build manifest (`§5.3.1`), live smoke, and deploy provenance |
| `G03` | `v1.1.0` | `Approved` | Inspection method, 18-field finding schema (`§5.5.5`), independent closure (`§5.7.5`), self-re-review (`§5.7.6`), release matrix (`§5.11.4`) |
| `H01` | `v2.0.0` | `Approved` | PR-blocking verification gates, bundle budgets (`§5.5.2`), manual spot checks (`§5.8.1`) |
| `H02` | `v2.0.0` | `Approved` | Agent access controls, untrusted input (`§5.4`), Owner Authorization (`§5.8.3`) |
| `Pageworks Subject-Local` | `5370befa` | `Subject-local` | `ARCHITECTURE.md`, `DESIGN.md`, `GLOSSARY.md`, `src/utils/preflight.ts`, `scripts/check-static.mjs`, `scripts/e2e/verify-pageworks.mjs` |

## 4. Summary

All **`562 / 562`** frozen Pilot 1 rows executed across 21 batches: **`551 Pass`**, **`10 Fail`**, **`1 Blocked`** (`C04-provenance:a`, with Owner `ADR 0041` Decision 3 gap acceptance), **`0 Pending`**. The `10` Fail rows against frozen subject `5370befa` consolidated into **`5` `Required` (`Major` `Non-Conformity`) findings** (`0 Blocking`, `0 Advisory`). All `5` defects were remediated on `main` by `Claude (Code / Web)` (`#266`, `#268`, `#269`, `#270`, `#280`) and independently re-verified **`10 / 10 Pass` (`0 Fail`, `0 pageErrors`)** by `Antigravity` in `PAGEWORKS-PILOT1-RERUN-10` (`#310`, PR `#311` merged `fb69c28`). With Repository Owner (`Approver` / `Inspection Reviewer`) closure confirmation recorded for all `5` findings (`G03 §5.7.5`, `§5.11.1`), `0` findings remain open.

| Priority | Count | Open | Closed |
| :--- | ---: | ---: | ---: |
| `Blocking` | `0` | `0` | `0` |
| `Required` | `5` | `0` | `5` |
| `Advisory` | `0` | `0` | `0` |

| Defect Class | Count |
| :--- | ---: |
| `Clipping & Overflow` | `1` |
| `Accessibility & Focus` | `2` |
| `Normative Preflight Citations` | `2` |

**Classification:** Non-conformities `5` · Observations `0`

**Release / promotion recommendation:** `Proceed` *(derived deterministically from `G03 §5.11.4`: `0` open findings; all `5` findings are `Closed` with independent `Measured` closure evidence from `PAGEWORKS-PILOT1-RERUN-10` on `9152a50` / `fb69c28`; Pilot 1 `0.2.0-pilot` ledger `assurance` is recorded as `Insufficient` solely due to mandatory high-criticality `C04-provenance:a` being `Blocked` on docs-only subject `5370befa`, covered by Owner `ADR 0041` Decision 3 gap acceptance).*

## 5. Findings

### 5.1 Full Finding Records (Blocking, Required, and Non-Conformities)

#### PW-INSP-20261207-F03 — Document gutter insert trigger clipped below 640 px

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F03` |
| **Affected Item** | `src/components/DocumentSectionPanels.tsx` (`#btn-slash-trigger`) |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.1.2 / B04 (v1.3.0) §5.1.1` (`R01-F03/gutter:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Clipping & Overflow` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 04) |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#269` (merged `a037c940c06ad2d5a1ca9d81b177389cb79d5323`, closes `#229`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `320px rect=[16,435,24,24] ok=true`, `390px rect=[16,360,24,24] ok=true`, `639px rect=[16,288,24,24] ok=true`, `640px rect=[4,296,24,24] ok=true`; Enter opens menu (`aria-expanded="true"`, `menu=1`) at all 4 widths |
| **Automation Gap** | `Yes — check T4-GUTTER-CLIP, workflow e2e.yml (PR-blocking), criterion #btn-slash-trigger rect inside viewport and clipping ancestors at 320/390/639/640 px` |

**Observed behavior.** Below `640 px` viewport width on frozen subject `5370befa`, `#btn-slash-trigger` sat at `-left-7`, placing its left edge at `x = -12` outside the viewport and clipping ancestors at `320`, `390`, and `639 px`.

**Evidence — Result.** On `5370befa`: `x = -12` (clipped) at `320`, `390`, `639 px`; `x = 4` (fits) at `640 px`. On fixed `9152a50`: `x = 16` (`ok=true`) at `320`, `390`, `639 px`; `x = 4` (`ok=true`) at `640 px`.

**Evidence — Method.** Batch 04 `probe-labels.cjs` (`Node v22.24.0`, Chromium `156.0.8078.79`); independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `src/components/DocumentSectionPanels.tsx` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Open Approved Document at `320×844`, `390×844`, `639×844`, and `640×844`; focus `#writing-surface textarea`; measure `#btn-slash-trigger` `getBoundingClientRect()` against viewport and clipping ancestors and press `Enter`.

**Recommended fix.** Remediated in PR `#269` (`a037c94`): reserve container gutter padding (`pl-7`) and place trigger at `left-0` below `sm` (`640 px`).

#### PW-INSP-20261207-O03 — Skip link fails to move focus in Document and is absent in Deck

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-O03` |
| **Affected Item** | `src/components/DocumentEditor.tsx`, `src/components/PresentationEditor.tsx`, `src/utils/skipLink.ts` |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.1.3 / D04 (v2.0.0) §5.2.4` (`R01-O03/skip:a`, `S01-skip/document-activate:a`, `S01-skip/deck-visible:a`, `S01-skip/deck-activate:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Accessibility & Focus` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batches 04 & 16) |
| **Protected / Finalized Area** | `No` (fix PR `#268` added E2E regression under R2 path `scripts/e2e/verify-pageworks.mjs` with Owner R2 review/merge) |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#268` (merged `580a7c2212efcdde741087fb05bf44b80f14ded9`, closes `#230`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `4 / 4 Pass` — first Tab reveals `Skip to writing surface` (`visible=true`, `focusVisible=true`, `outline: solid 2px`) in both Document and Deck; Enter focuses `MAIN#writing-surface` (`insideMain=true`) and preserves route hash (`#doc/...`, `#deck/...`) |
| **Automation Gap** | `No — landed in PR #268 (verifySkipLink in scripts/e2e/verify-pageworks.mjs, e2e.yml PR-blocking + src/utils/skipLink.test.ts in ci.yml)` |

**Observed behavior.** On frozen subject `5370befa`, activating Document's skip link left focus on `BODY` and mutated the hash to `#writing-surface`, while Presentation Editor had no skip link in the DOM.

**Evidence — Result.** On `5370befa`: Document `afterEnter = BODY (insideMain=false, hash=#writing-surface)`; Deck `linkPresentInDom = false`. On fixed `9152a50`: both editors expose first-stop skip link (`outline: solid 2px`) and move focus to `MAIN#writing-surface` while preserving route hash.

**Evidence — Method.** Batches 04 & 16 (`probe-labels.cjs`, `probe-keyboard-runtime.cjs`, Chromium `156.0.8078.79`); independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `DocumentEditor.tsx` & `PresentationEditor.tsx` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Open Document and Deck routes at `1440×900`, press `Tab` from `document.body`, verify skip link visibility and `:focus-visible` outline, then press `Enter` and inspect `document.activeElement` and `location.hash`.

**Recommended fix.** Remediated in PR `#268` (`580a7c2`) with shared `activateSkipLink` helper, `tabIndex={-1}` on `main#writing-surface`, Deck skip link, unit tests, and PR-blocking E2E assertion.

#### PW-INSP-20261207-S07 — Deck status select fails to commit on first ArrowDown + Enter at 390 px

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-S07` |
| **Affected Item** | `src/components/CustomSelect.tsx` (`button[aria-label="Deck status"]`) |
| **Violated Clause / Check ID** | `D03 (v2.2.0) §5.2.6 / D04 (v2.0.0) §5.2.1` (`S07-primitives/deck-status-select:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Accessibility & Focus` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 06) |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#270` (merged `f3f1b877d763d76238dfb392f5c41d142e52787e`, closes `#248`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `wide (1440×900)` `open=true`, `select=1/1 (Draft->In Review)`, `escape=true`; `compact (390×844)` `open=true`, `select=5/5 consecutive trials (Draft->In Review)`, `escape=true` |
| **Automation Gap** | `Yes — check S07-SELECT-KEYBOARD-390, workflow e2e.yml (PR-blocking), criterion compact 390x844 CustomSelect Enter+ArrowDown+Enter commits option without synthetic hover reset` |

**Observed behavior.** At `390×844` on frozen subject `5370befa`, opening the Deck status listbox under a still pointer fired a synthetic `mouseenter` on the underlying option, resetting the highlight moved by `ArrowDown` so `Enter` closed the listbox without changing `Draft`.

**Evidence — Result.** On `5370befa`: `3 / 3` compact runs stayed `Draft`. On fixed `9152a50`: `5 / 5` compact runs and `1 / 1` wide run committed `Draft -> In Review`.

**Evidence — Method.** Batch 06 `probe-select.cjs` (Chromium `156.0.8078.79`); independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `src/components/CustomSelect.tsx` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Open Deck editor at `390×844`, open compact left drawer → `Deck properties` → `Edit deck metadata`, focus `Deck status`, press `Enter`, `ArrowDown`, `Enter`, and inspect trigger label.

**Recommended fix.** Remediated in PR `#270` (`f3f1b87`): track pointer movement via `onMouseMove` only when `movementX` or `movementY` is non-zero.

#### PW-INSP-20261207-X01-SIGNOFF — Sign-off preflight check cites `E05 §5.8` instead of `E05 §5.5.7`

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-X01-SIGNOFF` |
| **Affected Item** | `src/utils/preflight.ts` (Sign-Off Block preflight rule) |
| **Violated Clause / Check ID** | `E05 (v2.0.0) §5.5.7` (`X01-rule/signoff-engine:a`, `X01-rule/signoff-panel:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Normative Preflight Citations` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 08) |
| **Protected / Finalized Area** | `Yes — R2 path src/utils/preflight.ts; Owner R2 review & merge on PR #266` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#266` (merged `eedb66558242569ee5ec309949369d21d7de4b85`, closes `#255`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2 / 2 Pass` — both missing-Name and missing-Role triggers emit `ch3:E05 §5.5.7|Sign-off block entry must specify both Name and Role.` in engine and live Preflight panel; paired control clean |
| **Automation Gap** | `No — landed in PR #266 (unit test in src/utils/preflight.test.ts, ci.yml verify PR-blocking)` |

**Observed behavior.** On frozen subject `5370befa`, an incomplete Sign-Off Block correctly raised the error message but cited `E05 §5.8` instead of `E05 §5.5.7`.

**Evidence — Result.** On `5370befa`: clause tag `E05 §5.8`. On fixed `9152a50`: clause tag `E05 §5.5.7` in both engine output and live Preflight panel for both triggers; paired control clean.

**Evidence — Method.** Batch 08 `probe-body.mjs`; independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, `tsx 4.23.15`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `src/utils/preflight.ts` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Inject missing-Name and missing-Role `signoff` blocks into Chapter 3 of `workspace-roundtrip.pageworks.json`; evaluate `runDocumentPreflight` and inspect `#pw-doc-preflight-panel`.

**Recommended fix.** Remediated in PR `#266` (`eedb665`) with unit test pinning `E05 §5.5.7`.

#### PW-INSP-20261207-X01-TABLE — Table Source and blank-cell preflight checks cite `E05 §5.5` instead of `E05 §5.4.6` / `§5.4.5`

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-X01-TABLE` |
| **Affected Item** | `src/utils/preflight.ts` (Table Source & blank data cell preflight rules) |
| **Violated Clause / Check ID** | `E05 (v2.0.0) §5.4.5 & §5.4.6` (`X01-rule/table-source-engine:a`, `X01-rule/table-empty-cell-engine:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Normative Preflight Citations` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 15) |
| **Protected / Finalized Area** | `Yes — R2 path src/utils/preflight.ts; Owner R2 review & merge on PR #280` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#280` (merged `5c9a992744aff24a729bce91dbc1e7189177a323`, closes `#275`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2 / 2 Pass` — frozen trigger fixtures emit `ch1:E05 §5.4.6|Table 1 is missing a Source: line underneath.` and `ch1:E05 §5.4.5|Table 1 row 1, column 2 is blank (use "—" if not applicable).`; paired controls clean |
| **Automation Gap** | `No — landed in PR #280 (unit test in src/utils/preflight.test.ts, ci.yml verify PR-blocking)` |

**Observed behavior.** On frozen subject `5370befa`, the missing-Source and blank-data-cell table checks raised the expected messages but cited `E05 §5.5` instead of `E05 §5.4.6` and `E05 §5.4.5`.

**Evidence — Result.** On `5370befa`: both cited `E05 §5.5`. On fixed `9152a50`: missing-Source cites `E05 §5.4.6`, blank-cell cites `E05 §5.4.5`; paired controls clean.

**Evidence — Method.** Batch 15 `probe-fixture-rules.mjs`; independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, `tsx 4.23.15`).

**Evidence — Subject.** `src/utils/preflight.ts` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Run `runDocumentPreflight` against frozen `table-source-{trigger,control}.pageworks.json` and `table-empty-cell-{trigger,control}.pageworks.json`.

**Recommended fix.** Remediated in PR `#280` (`5c9a992`) with unit test pinning `E05 §5.4.6` and `E05 §5.4.5`.

### 5.2 Advisory Observations Summary

None.

## 6. Protected & Finalized Areas

| Finding ID | Item | Authorization required | Protected-Area Authorization reference | Status |
| :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F03` | `src/components/DocumentSectionPanels.tsx` | No | `N/A` | `Closed` |
| `PW-INSP-20261207-O03` | `DocumentEditor.tsx`, `PresentationEditor.tsx`, `scripts/e2e/verify-pageworks.mjs` | Yes (R2 path `scripts/e2e/`) | Repository Owner R2 review & merge on PR `#268` (`580a7c2`) | `Closed` |
| `PW-INSP-20261207-S07` | `src/components/CustomSelect.tsx` | No | `N/A` | `Closed` |
| `PW-INSP-20261207-X01-SIGNOFF` | `src/utils/preflight.ts` | Yes (R2 path) | Repository Owner R2 review & merge on PR `#266` (`eedb665`) | `Closed` |
| `PW-INSP-20261207-X01-TABLE` | `src/utils/preflight.ts` | Yes (R2 path) | Repository Owner R2 review & merge on PR `#280` (`5c9a992`) | `Closed` |

## 7. Remediation Plan

| PR / Task | Closes findings | Risk Class | Protected-Area Authorization | Manual verification | Acceptance criteria |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PR `#269` (`a037c94`, merged) | `PW-INSP-20261207-F03` | `R1` | `No` | `N/A` | `#btn-slash-trigger` lies inside viewport and clipping ancestors at `320`, `390`, `639`, `640 px` and opens menu on `Enter` |
| PR `#268` (`580a7c2`, merged) | `PW-INSP-20261207-O03` | `R2` | `Yes — Owner R2 review/merge` | `H01 §5.8.1` screen-reader spot check deferred | First Tab reveals skip link (`solid 2px`) and Enter moves focus to `MAIN#writing-surface` preserving route hash in Document & Deck |
| PR `#270` (`f3f1b87`, merged) | `PW-INSP-20261207-S07` | `R1` | `No` | `N/A` | `Enter`, `ArrowDown`, `Enter` on Deck status select commits option reliably at `1440×900` and `390×844` |
| PR `#266` (`eedb665`, merged) | `PW-INSP-20261207-X01-SIGNOFF` | `R2` | `Yes — Owner R2 review/merge` | `N/A` | Incomplete Sign-Off Block emits `E05 §5.5.7` in engine and live Preflight panel |
| PR `#280` (`5c9a992`, merged) | `PW-INSP-20261207-X01-TABLE` | `R2` | `Yes — Owner R2 review/merge` | `N/A` | Missing table Source cites `E05 §5.4.6` and blank table data cell cites `E05 §5.4.5` |

## 8. Automation Gaps

| Finding ID | Machine-detectable | Proposed check ID | Target workflow | Pass/fail criterion | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F03` | `Yes` | `T4-GUTTER-CLIP` | `e2e.yml` (`PR`-blocking) | Fail if `#btn-slash-trigger` rect overflows viewport or clipping ancestors at `320`/`390`/`639`/`640 px` | `Proposed` (carried forward per `G03 §5.10.6`) |
| `PW-INSP-20261207-O03` | `Yes` | `A11Y-SKIP-LINK` | `e2e.yml` & `ci.yml` (`PR`-blocking) | Fail if skip link is missing, lacks `2px` solid ring, or fails to focus `#writing-surface` | `Landed` (PR `#268`) |
| `PW-INSP-20261207-S07` | `Yes` | `S07-SELECT-KEYBOARD-390` | `e2e.yml` (`PR`-blocking) | Fail if `Enter` + `ArrowDown` + `Enter` on compact `CustomSelect` fails to commit option | `Proposed` (carried forward per `G03 §5.10.6`) |
| `PW-INSP-20261207-X01-SIGNOFF` | `Yes` | `PREFLIGHT-SIGNOFF-CLAUSE` | `ci.yml` (`PR`-blocking) | Fail if incomplete Sign-Off Block does not cite `E05 §5.5.7` | `Landed` (PR `#266`) |
| `PW-INSP-20261207-X01-TABLE` | `Yes` | `PREFLIGHT-TABLE-CLAUSES` | `ci.yml` (`PR`-blocking) | Fail if missing Source does not cite `E05 §5.4.6` or blank cell does not cite `E05 §5.4.5` | `Landed` (PR `#280`) |

## 9. Closure Log

| Finding ID | Date Closed | Remediation PR | Independent Closure Evidence (`G03 §5.7.5`, `§5.11.1`) | Confirmed By |
| :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F03` | `2026-12-16` | `#269` (`a037c94`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `R01-F03/gutter` `Pass` (`320`/`390`/`639`/`640 px` in-bounds, menu opens) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-O03` | `2026-12-16` | `#268` (`580a7c2`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `4/4 Pass` (`R01-O03/skip`, `S01-skip/document-activate`, `S01-skip/deck-visible`, `S01-skip/deck-activate`) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-S07` | `2026-12-16` | `#270` (`f3f1b87`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `S07-primitives/deck-status-select` `Pass` (`1440×900` `1/1`, `390×844` `5/5` commits) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-X01-SIGNOFF` | `2026-12-16` | `#266` (`eedb665`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2/2 Pass` (`X01-rule/signoff-engine`, `X01-rule/signoff-panel` emit `E05 §5.5.7`) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-X01-TABLE` | `2026-12-16` | `#280` (`5c9a992`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2/2 Pass` (`X01-rule/table-source-engine` `E05 §5.4.6`, `X01-rule/table-empty-cell-engine` `E05 §5.4.5`) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |

## 10. Sign-Off

| Role | Named Party | Principal ID | Decision / Date |
| :--- | :--- | :--- | :--- |
| **Inspector** | `Claude (Code / Web)` (Batches `01–17`) & `Antigravity` (Batches `18–21`, `ADR 0041`) | `claude-pageworks-200-inspector` (frozen scope principal) | Execution completed `2026-12-16` (`562 / 562` rows) |
| **Inspection Reviewer** | Hary Irfantri (Repository Owner, `ADR 0030`) | `owner-pageworks-200-reviewer` | Candidate review & 5 finding closures confirmed `2026-12-16T13:36:13Z` |
| **Approver** | Hary Irfantri (Repository Owner) | `haryirfantri` | Candidate approval & Pilot 1 finalization authorized `2026-12-16T13:36:13Z` |

<!-- inspection-report-facts:0.2.0-pilot -->
```json
{"assessmentTime":"2026-12-11T00:00:00Z","assurance":"Insufficient","assuranceRationale":"All 562 frozen rows executed (551 Pass, 10 Fail, 1 Blocked, 0 Pending). All 5 findings covering the 10 Fail rows against 5370befa were remediated on main (#266, #268, #269, #270, #280) and independently verified 10/10 Pass in PAGEWORKS-PILOT1-RERUN-10 (Antigravity, 9152a50, PR #311 fb69c28) with Repository Owner closure confirmation under G03 §5.7.5. The 0.2.0-pilot ledger records assurance=Insufficient solely because mandatory high-criticality row C04-provenance:a is Blocked on docs-only commit 5370befa (no live-smoke run exists); Repository Owner accepted CI verify run 48742284034 plus local dist/build-info.json as an ADR 0026 evidence-gap disposition in ADR 0041 Decision 3 without re-freezing.","factsVersion":"0.2.0-pilot","findings":[{"awaitingProtectedAuthorization":false,"decisionRefs":[{"kind":"attestation","label":"Owner finding-closure attestation (closure-F03.json)","namespace":"standards-pageworks/pilot1","objectId":"closure-F03.json","revision":"pilot1-final-r1","sha256":"d48cebd6bad956049c8eb48b18d4088089faa11aa1b1c00a4448b75e77cbb8a8"}],"dueDate":"2027-01-01","evidenceRefs":[{"kind":"artifact","label":"Issue #229 remediation and closure trace","namespace":"standards-pageworks/pilot1-issues","objectId":"issue-229.json","revision":"pilot1-final-r1","sha256":"ed58a43fb1ef18d281779e6f7be069d4b3c0596632ba297e9623936dbfb93959"},{"kind":"artifact","label":"PAGEWORKS-PILOT1-RERUN-10 evaluated results (10/10 Pass on 9152a50)","namespace":"standards-pageworks/pilot1-rerun-10","objectId":"rerun-10-results.json","revision":"rerun-10-r1","sha256":"36ada21433dbd3aa50ca052175fb07353460b87c53c5d4922df457aa0b0808ee"}],"id":"PW-INSP-20261207-F03","kind":"Non-Conformity","newShallBreach":false,"priority":"Required","rowIds":["R01-F03/gutter:a"],"severity":"Major","status":"Closed"},{"awaitingProtectedAuthorization":false,"decisionRefs":[{"kind":"attestation","label":"Owner finding-closure attestation (closure-O03.json)","namespace":"standards-pageworks/pilot1","objectId":"closure-O03.json","revision":"pilot1-final-r1","sha256":"479901febc8d87a59c86064bb945dca50b5d8ed99a093fce8e4d0579791f1c9d"}],"dueDate":"2027-01-01","evidenceRefs":[{"kind":"artifact","label":"Issue #230 remediation and closure trace","namespace":"standards-pageworks/pilot1-issues","objectId":"issue-230.json","revision":"pilot1-final-r1","sha256":"3f0d377c7233fcb459b617328f50f988453ece25a2284ced655c70c1a52f3287"},{"kind":"artifact","label":"PAGEWORKS-PILOT1-RERUN-10 evaluated results (10/10 Pass on 9152a50)","namespace":"standards-pageworks/pilot1-rerun-10","objectId":"rerun-10-results.json","revision":"rerun-10-r1","sha256":"36ada21433dbd3aa50ca052175fb07353460b87c53c5d4922df457aa0b0808ee"}],"id":"PW-INSP-20261207-O03","kind":"Non-Conformity","newShallBreach":false,"priority":"Required","rowIds":["R01-O03/skip:a","S01-skip/document-activate:a","S01-skip/deck-visible:a","S01-skip/deck-activate:a"],"severity":"Major","status":"Closed"},{"awaitingProtectedAuthorization":false,"decisionRefs":[{"kind":"attestation","label":"Owner finding-closure attestation (closure-S07.json)","namespace":"standards-pageworks/pilot1","objectId":"closure-S07.json","revision":"pilot1-final-r1","sha256":"5788c823cae77e94909ccc219ba8168b7b5965a765c1eddb1d19218c49a90fc4"}],"dueDate":"2027-01-01","evidenceRefs":[{"kind":"artifact","label":"Issue #248 remediation and closure trace","namespace":"standards-pageworks/pilot1-issues","objectId":"issue-248.json","revision":"pilot1-final-r1","sha256":"e5c65f7380b9ae9cd3272ae1c2eff45bd8e1adad5860b3d7d772d893be308c90"},{"kind":"artifact","label":"PAGEWORKS-PILOT1-RERUN-10 evaluated results (10/10 Pass on 9152a50)","namespace":"standards-pageworks/pilot1-rerun-10","objectId":"rerun-10-results.json","revision":"rerun-10-r1","sha256":"36ada21433dbd3aa50ca052175fb07353460b87c53c5d4922df457aa0b0808ee"}],"id":"PW-INSP-20261207-S07","kind":"Non-Conformity","newShallBreach":false,"priority":"Required","rowIds":["S07-primitives/deck-status-select:a"],"severity":"Major","status":"Closed"},{"awaitingProtectedAuthorization":false,"decisionRefs":[{"kind":"attestation","label":"Owner finding-closure attestation (closure-X01-SIGNOFF.json)","namespace":"standards-pageworks/pilot1","objectId":"closure-X01-SIGNOFF.json","revision":"pilot1-final-r1","sha256":"c42e2313b486d54722591a0d4ace26bc7c9ebf4d8cbbd1aa82d530401d0bddb9"}],"dueDate":"2027-01-01","evidenceRefs":[{"kind":"artifact","label":"Issue #255 remediation and closure trace","namespace":"standards-pageworks/pilot1-issues","objectId":"issue-255.json","revision":"pilot1-final-r1","sha256":"dd99ad12d2882010a939d9e2dad3fdfb682333473dfeee45e4cf3dfa4fd5abdb"},{"kind":"artifact","label":"PAGEWORKS-PILOT1-RERUN-10 evaluated results (10/10 Pass on 9152a50)","namespace":"standards-pageworks/pilot1-rerun-10","objectId":"rerun-10-results.json","revision":"rerun-10-r1","sha256":"36ada21433dbd3aa50ca052175fb07353460b87c53c5d4922df457aa0b0808ee"}],"id":"PW-INSP-20261207-X01-SIGNOFF","kind":"Non-Conformity","newShallBreach":false,"priority":"Required","rowIds":["X01-rule/signoff-engine:a","X01-rule/signoff-panel:a"],"severity":"Major","status":"Closed"},{"awaitingProtectedAuthorization":false,"decisionRefs":[{"kind":"attestation","label":"Owner finding-closure attestation (closure-X01-TABLE.json)","namespace":"standards-pageworks/pilot1","objectId":"closure-X01-TABLE.json","revision":"pilot1-final-r1","sha256":"cc9cec4d3b5e2c3a386c092dc99e8bc6e3134100202644aba9b4c5424038cf48"}],"dueDate":"2027-01-01","evidenceRefs":[{"kind":"artifact","label":"Issue #275 remediation and closure trace","namespace":"standards-pageworks/pilot1-issues","objectId":"issue-275.json","revision":"pilot1-final-r1","sha256":"91a6479affb9892b08787de52a604d7c0f42ebfc8f273414b1cf311b4af65136"},{"kind":"artifact","label":"PAGEWORKS-PILOT1-RERUN-10 evaluated results (10/10 Pass on 9152a50)","namespace":"standards-pageworks/pilot1-rerun-10","objectId":"rerun-10-results.json","revision":"rerun-10-r1","sha256":"36ada21433dbd3aa50ca052175fb07353460b87c53c5d4922df457aa0b0808ee"}],"id":"PW-INSP-20261207-X01-TABLE","kind":"Non-Conformity","newShallBreach":false,"priority":"Required","rowIds":["X01-rule/table-source-engine:a","X01-rule/table-empty-cell-engine:a"],"severity":"Major","status":"Closed"}],"limitations":["Targeted tranche of 562 applicable rows out of 3,022 applicable baseline rows (PR #198); remaining 2,460 rows remain outside this tranche.","C04-provenance:a is Blocked on docs-only frozen subject 5370befa (no live-smoke run exists); Owner ADR 0026 gap acceptance recorded in ADR 0041 Decision 3.","Batches 18-21 (280 rows) and PAGEWORKS-PILOT1-RERUN-10 (10 rows) were executed by Antigravity on Windows x64 with Chrome 159.0.8154.58 (disclosed per ADR 0026 E5 and ADR 0041); Batches 01-17 (282 rows) were executed by Claude (Code / Web) on Linux x86_64 with Chromium 156.0.8078.79.","Single Chromium/Chrome browser engine family; live screen-reader assistive-technology spot checks remain separate per H01 §5.8.1."],"qualifiedGapRowIds":[],"qualifiedGaps":[],"releaseRecommendation":"Proceed","resultContentDigest":"f4ec3af427f3476e1a849bbe47a87c79838487e6cb9f2ab8260ba763d4f9c856","revision":1,"runId":"PAGEWORKS-PILOT1-200","scopeDigest":"8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf","scopeRevision":1}
```
<!-- /inspection-report-facts -->
