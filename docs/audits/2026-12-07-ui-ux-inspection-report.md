---
template: TPL-G03-01
governed_by: G03 (v1.0)
inspection_id: "PW-INSP-20261207-01"
activity: Inspection
subject_type: Product
subject_profile: repository
date: "2026-12-07"
status: Open
inspected_ref: "4bc3100"
inspector: Antigravity
inspection_reviewer: Hary Irfantri
approver: Hary Irfantri
cadence: annually
next_review: "2027-12-07"
release_recommendation: Proceed with conditions
draft_pilot: false
---

# Standards Pageworks Website-Wide UI & UX — Inspection Report

## 1. Metadata

| Field | Value |
| :--- | :--- |
| **Inspection ID** | `PW-INSP-20261207-01` |
| **Activity** | `Inspection` |
| **Subject Profile** | `Repository-Backed` |
| **Subject Type** | `Product` |
| **Subjects** | **Standards Pageworks** (`haryirfantri/standards-pageworks`) interactive UI & UX across workspace and editor views |
| **Date** | `2026-12-07` |
| **Status** | `Open` |
| **Inspected commit / version** | `4bc3100` (`main`) |
| **Latest re-verification** | `c6f498bf0a758b4d1fd744ec5cfc123b0a2c75d4` (`c6f498b`, `main`, built `2026-12-08T10:25:40.364Z`) on `2026-12-08`; live `/build-info.json` matched the source SHA exactly (no source/build mismatch); independent review confirmed 2026-12-09 WITA; post-merge live T4 smoke at `f93bdfe05d65e1681298709a11f9efd87c50fa5e` (see §2) |
| **Inspector** | Antigravity |
| **Inspection Reviewer** | Hary Irfantri (baseline); [Gemini (Task: Linux sandbox + GitHub MCP)](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860) for F02 closure confirmation |
| **Approver** | Hary Irfantri |
| **Inspection cadence** | `annually` (declared in `AGENTS.md` Conformance block; registered in `standards-design/tools/product-inspections.json`) |
| **Next review** | `2027-12-07` (annual; F02 event-driven closure review completed `2026-12-09` WITA) |
| **Draft pilot** | `false — conforming baseline under G03 (v1.0.0); initial measurements preserved from 2026-12-07 commit 4bc3100 with F01 (#123), F10 (#125), T1–T6 (#130), F08 (#139), F06 (#138), F09 (#137), 8619b54 re-verification observations (O10–O12), and the 2026-12-08 c6f498b F02 re-verification and 2026-12-09 closure recorded` |
| **Scope in** | All 40 files in `src/components/`, [`src/App.tsx`](../../src/App.tsx), [`index.html`](../../index.html), [`src/index.css`](../../src/index.css), [`src/styles/irvantri-tokens.css`](../../src/styles/irvantri-tokens.css), and [`src/utils/responsiveControl.ts`](../../src/utils/responsiveControl.ts) across `1440×900`, `768×1024`, `390×844`, and `320×640` viewports and `Light`, `Irvantri`, and `Dark` themes |
| **Scope out** | Automated backend/worker deploy configuration, external Cloudflare runtime logs, pure utility unit logic unrelated to rendered chrome, and live external assistive-technology user testing (screen-reader spot checks remain tracked per `H01 §5.8.1`) |

## 2. Method

* **Subjects inspected:** All 40 components in `src/components/`, [`src/App.tsx`](../../src/App.tsx), [`index.html`](../../index.html), [`src/index.css`](../../src/index.css), [`src/styles/irvantri-tokens.css`](../../src/styles/irvantri-tokens.css), and [`src/utils/responsiveControl.ts`](../../src/utils/responsiveControl.ts) at commit `4bc3100` (`main`).
* **Applicable environments:** Viewports `1440×900` (Expanded desktop), `768×1024` (Medium tablet), `390×844` (Compact mobile), and `320×640` (Compact reflow floor); themes `Light`, `Irvantri`, and `Dark`.
* **Interfaces and states:** Workspace Home (`Launchpad`, `Folios`, `Figures`, `WorkspacePreviewRail`, mobile selection strip), `DocumentEditor` (`Outline`, `Cover`, `Structured Panels`, prose writing surface, `DocumentAssetsPanel`, `Preview`/`Preflight`/`Export`), `PresentationEditor` (`PresentationOutlineRail`, `Deck`/`Slide` editor, mobile preview drawer), and modal dialogs (`ConfirmDialog`, `AssetInspectDialog`, `AssetPickerPopover`, `CustomSelect`).
* **Samples and fixtures:** Exhaustive component source inspection across the 40 `src/components/` files paired with live rendered DOM and bounding-box verification across the four target viewports and three themes.
* **Tools and versions:** Live multi-viewport Chromium DOM/computed-style inspection and static source inspection against commit `4bc3100`. *(Note: restructuring into `TPL-G03-01` consumed all 2026-12-07 measurements verbatim with zero re-measurement.)*
* **Sampling strategy and limitations:** Exhaustive over `src/components/` source and key interactive states; does **not** constitute a whole-site `WCAG 2.2 AA` conformance claim (`WCAG-EM`), and no real external end users or live screen-reader assistive-technology user sessions were conducted during this inspection.
* **Evaluator expertise:** UI/UX design-system conformance, responsive layout inspection, and WCAG 2.2 AA accessibility evaluation conducted by AI Inspector (`Antigravity`), subject to Repository Owner (`Hary Irfantri`) review and sign-off.
* **Profile clauses marked N/A:** None — `standards-pageworks` is in the `Repository-Backed` and `Deployed-App` profiles; all `G03 (v1.0.0)` inspection clauses apply.
* **Follow-up re-verification (`8619b54`, 2026-12-07):** Independent Playwright Chromium, `axe-core` (`wcag2a`/`wcag2aa`/`wcag21aa`/`wcag22aa`), Lighthouse (Accessibility `100`, Best Practices `100`, SEO `80`), and `npm run check:static` re-verification across `1440×900`, `1024×768`, `768×1024`, `390×844`, and `320×640` in `Light`, `Irvantri`, and `Dark` executed by `OpenCode (DeepSeek V4.1 Flash Free)` (platform not yet registered in `AGENTS.md` §7 Platforms; noted for Owner awareness) and folded after code-level verification against `8619b54`. Confirmed `F01`/`F10` remain closed, `F06` (`#138`), `F08` (`#139`), and `F09` (`#137`) remediated and closed, `F02` still open (`overflow-x-hidden` on `body`/`#root`/`<main>` masks child clipping from `documentElement.scrollWidth`), `check:static` `T1` OK (`10` tokens), `T2` `272`/`272`, `T3` `78` pairs (failing pairs shrank `2 → 1`), `T6` `18`/`18`, hard-fail `Retired UI nomenclature` `0`, and recorded net-new advisory observations `O10`–`O12` plus the `GLOSSARY.md` §4 divergence under `O07`.
* **OpenCode F02 re-verification (`c6f498b`, 2026-12-08):** Remediation-author platform's read-only Playwright DOM measurement against the deployed build `https://standards-pageworks.haryirfantri.workers.dev/`, whose `/build-info.json` returned `sha: c6f498bf0a758b4d1fd744ec5cfc123b0a2c75d4`, `shortSha: c6f498b`, `branch: main`, `builtAt: 2026-12-08T10:25:40.364Z` — an exact match to the pinned source SHA (no source/build mismatch). Criteria pinned to `D02 (v2.1.0) §5.1.2`, `D03 (v2.2.0) §5.1.2`, and `G03 (v1.0.0) §§5.6.4, 5.7.5, 5.11.1, 5.11.4`; criteria source `standards-design` at `3d81f13b4d2ac60dfa33bbda03c21d05d6a3ea5b`. Runtime: Playwright-bundled Chromium `159.0.8154.6` (headless, Windows), Node `26.14.0`, npm `11.21.3` (OpenCode/T3 Code has no pinned `bun@1.4.5`). Fixture: two isolated synthetic folios (`SYN-001` `Formal Document`, `SYN-002` `16:9 Presentation`) seeded only into `localStorage["pageworks-workspace-library-v1"]`; no production data was read, changed, or submitted. Viewports: `320×640` plus the `359/360` and `479/480` boundary pairs. Method: `getBoundingClientRect()`, computed styles, ancestor clipping/overflow bounds, `elementFromPoint()`, programmatic focus reachability, and `documentElement`/`#main-workspace` `scrollWidth`; screenshots retained locally outside the repository. Verification run: `npm run check` passed (`207/207` unit tests, build, `check:static -- --check-dist` → all static checks passed) and `node scripts/e2e/verify-pageworks.mjs --url https://standards-pageworks.haryirfantri.workers.dev/` passed, including `PASS [reflow] Workspace (320px Compact): 0px horizontal overflow` and the CTA bounds assertion. Limitations: a single headless Chromium engine; short synthetic titles; no external assistive-technology user session; a `200%` root-font proxy was run at `320/360/480 px` (no page-level horizontal overflow; hero controls stayed inside `#main-workspace`), but browser text-only zoom was not separately exercised; at that revision `T4` asserted page-level overflow and CTA bounds only, before the #165 enhancement.
* **Independent F02 closure confirmation (2026-12-09 WITA, 2026-12-08T21:16:11Z):** [Gemini Task's independent review comment](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860) independently re-measured the pinned `c6f498bf0a758b4d1fd744ec5cfc123b0a2c75d4` production build (matching live manifest, same criteria pin `3d81f13b4d2ac60dfa33bbda03c21d05d6a3ea5b`) via CDP, headless Chromium `156.0.8078.73` on Debian 12. Six isolated synthetic folios (SYN-001–006) in localStorage only; actual Tab traversal and pointer hit-testing; 320×640 and 359/360/479/480 boundary sweep. Overlay scrollbars yield 320 px main client width vs OpenCode's 310 px; containment invariants hold. All four conditions passed. 200% root-font proxy passed at 320/360/480, not native text-only zoom; short synthetic titles, no other engines or live screen-reader session. The reviewer explicitly confirmed objective closure evidence under G03 §§5.6.4, 5.7.5, 5.11.1, contingent on automation convergence.
* **F02 automation convergence and final-build verification (2026-12-09 WITA):** [PR #166](https://github.com/Irvantri-Standards/standards-pageworks/pull/166) (issue #165) merged as `f93bdfe05d65e1681298709a11f9efd87c50fa5e`, changing only `scripts/e2e/verify-pageworks.mjs` (+385/−0). [Independent technical review](https://github.com/Irvantri-Standards/standards-pageworks/pull/166#issuecomment-7534235304) approved head `6ef92fd` and detected all four isolated browser-only negative controls on its exact preview (hero translated 30 px, search narrowed to 24 px, strip nowrap, Actions widened to 52 px); full local suite unavailable to that reviewer due to missing libatk, so CI supplies full-suite evidence. [Main CI](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581279), [main E2E](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581257/job/147896120344) and [live smoke](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) all passed; actual live manifest matched `f93bdfe05d65e1681298709a11f9efd87c50fa5e` at 2026-12-08T23:14:31Z. Both full suites executed all 20 populated-workspace F02 groups without retry, six imported synthetic Markdown folios in separate browser context, Chromium 159.0.8154.6 / Node v22.23.5. Native CDP editor geometry and actual text containment replace the earlier incorrect double subtraction of CSS padding; at 320 px, 86 px placeholder fits exactly in 86 px native editing viewport (100 px CSS content, 14 px native decoration). Prior CI failures were measurement false positives, not evidence of product clipping. T4 is PR-blocking with no ratchet, 1 CSS px geometry-rounding tolerance only, and fails closed if native geometry is unavailable. No production source changed between the inspected and automation commits. ChatGPT reconciled these recorded sources, did not perform a fresh browser run; native text-only zoom, screen-reader use and non-Chromium testing are not claimed.

## 3. Criteria Catalog

| Criterion source | Version | Normative status | Scope of application |
| :--- | :--- | :--- | :--- |
| `A04` | `v1.3.0` | `Approved` | Non-conformity severity (`§5.2.1`), closure evidence (`§5.2.3`), waivers (`§5.4`), periodic vs. newly introduced `Major` gating (`§5.4.1`) |
| `B02` | `v2.3.0` | `Approved` | Color tokens, semantic pairings, Dark surface contrast rules (`§5.7`) |
| `B04` | `v1.3.0` | `Approved` | `4 px` spacing grid (`§5.1.1`), control height tiers (`§5.1.4`), `12 px` compact separation (`§5.1.5`), corner radii & elevation (`§5.2.1`–`§5.2.3`) |
| `C02` | `v1.4.0` | `Approved` | Controlled terminology and prohibited/retired UI terms (`§5.5`) |
| `C03` | `v1.0.1` | `Approved` | Sentence-case UI microcopy (`§5.1.2`) and UI writing discipline |
| `D02` | `v2.1.0` | `Approved` | `320 px` reflow floor (`§5.1.2`), skip links (`§5.1.3`), shell & footer parity (`§5.4.1`) |
| `D03` | `v2.2.0` | `Approved` | Control sizing tiers (`§5.1.2`), label associations (`§5.2.1`), custom listbox (`§5.2.6`), compact card reflow (`§5.3.3`), dialogs (`§5.6.1`) |
| `D04` | `v2.0.0` | `Approved` | Accessibility targets, compact spacing (`§5.1.3`), solid 2 px focus indicators (`§5.2.1`–`§5.2.4`) |
| `G01` | `v2.0.0` | `Approved` | One-concern PR workflow, Risk Classes `R0`–`R2`, branch naming (`§5.5`) |
| `H01` | `v2.0.0` | `Approved` | PR-blocking CI checks (`§5.6.1`), manual keyboard/screen-reader spot checks (`§5.8.1`) |
| `G03` | `v1.0.0` | `Approved` | Cross-product inspection method, finding schema, automation convergence (`§5.10`), and release matrix (`§5.11.4`) |
| `DESIGN.md` | repo `4bc3100` | `Subject-local` | Pageworks sidebar parity (`§4`), monospace boundary (`§2`), popover spacing (`§4`), Finalized UI Areas (`§5`) |
| `ARCHITECTURE.md` | repo `4bc3100` | `Subject-local` | Protected Working Areas (`§5`) |
| `GLOSSARY.md` | repo `4bc3100` | `Subject-local` | Canonical Folio/Figure nomenclature (`§1`, `§4`, `§5`) |
| `WCAG 2.2 AA` | `2023-10-05` | `External` | `1.4.10` Reflow (exempts content requiring 2D layout such as print sheets/tables) & `2.5.8` Target Size (Minimum `24×24 px`, exempting inline & spaced targets); Irvantri `D02`/`B04`/`D03` impose stricter zero-overflow and `30/36/44 px` rules |

> Cite Standards Design rules as `[CODE] (vMAJOR.MINOR.ERRATA) §[Clause]` (`A02 §5.7.2`). Both `G03 (v1.0.0)` and `A04 (v1.3.0)` are `Approved`.

## 4. Summary

The core 3-pane workbench architecture, collapsed `56 px` rails, and Light / Irvantri / Dark surface hierarchy provide a strong foundation, and print-faithful A4 / 16:9 sheet previews remain isolated and legible across themes. Live multi-viewport inspection, exhaustive component review across interactive chrome, and `8619b54` follow-up re-verification identified **27 findings** (`3` `Blocking`, `12` `Required`, `12` `Advisory`), including **14 `Major` non-conformities** and **13 observations** (with `5` findings closed as of `8619b54`: `F01`, `F06`, `F08`, `F09`, `F10`). OpenCode's `c6f498b` re-verification and Gemini Task's independent confirmation measured all four `F02` sub-defects within their criteria. T4 convergence landed in #166 and passed main/live checks at `f93bdfe`; F02 is now Closed (2026-12-09 WITA). On 2026-12-26, F04, F05, F07 and F15 were closed, and the closure of F03 on 2026-12-16 was recorded. Later on 2026-12-26, the Approver decided on O01 to O12. O06, O08 and O10 were then fixed and closed, and O07 on 2026-12-27. The baseline remains Open: 17 Closed, 5 Accepted Risk, 5 Open.

| Priority | Baseline count | Open | Accepted Risk | Closed |
| :--- | ---: | ---: | ---: | ---: |
| `Blocking` | `3` | `0` | `0` | `3` |
| `Required` | `12` | `4` | `0` | `8` |
| `Advisory` | `12` | `1` | `5` | `6` |

| Defect Class *(Pageworks UI Pilot Taxonomy)* | Count |
| :--- | ---: |
| `Layout & Alignment Parity` | `10` |
| `Clipping & Overflow` | `4` |
| `Control Sizing & Touch Targets` | `4` |
| `Broken CSS & Token Resolution` | `2` |
| `Accessibility & Focus` | `2` |
| `Nomenclature & Terminology` | `1` |
| `Typography & Monospace Boundary` | `1` |
| `Dead Code & Drift` | `2` |
| `Performance & Build` | `1` |
| `Security & Supply Chain` | `0` |

**Classification:** Non-conformities `14` (`14` `Major`, `0` `Critical`, `0` `Minor`) · Observations `13`

**Release / promotion recommendation:** `Proceed with conditions`

> Derived from `G03 (v1.0.0) §5.11.4` as of 2026-12-27: all three Blocking findings (F01, F02, F10) are Closed; no open Critical finding, newly introduced unwaived SHALL breach, or overdue unwaived Major is recorded. The four remaining Required Major non-conformities (F11–F14) are pre-existing and covered by the waiver [REC-A04-117](https://github.com/Irvantri-Standards/standards-design/blob/main/05_Records/REC-A04-117_Pageworks-Interface-Findings-Waiver.md) until 2027-03-26. One Advisory observation (O02) remains Open, five are Accepted Risk and six are Closed. The 5 open findings require continued tracking and applicable protected-area authorization; recommendation is `Proceed with conditions`, not `Proceed`. This is a recommendation, not Approver acceptance or a new whole-site inspection. F02 closure rests on independent reviewer confirmation and merged T4 evidence, not merely PR #146 merge.

## 5. Findings

### 5.1 Full Finding Records (Blocking, Required, and Non-Conformities)

#### PW-INSP-20261207-F01 — Dead fractional spacing tokens compile to `0 px`

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F01` |
| **Affected Item** | [`src/components/WorkbenchSidebar.tsx:775,799,885`](../../src/components/WorkbenchSidebar.tsx#L775), [`src/components/WorkbenchPreflightPanel.tsx:132`](../../src/components/WorkbenchPreflightPanel.tsx#L132), [`src/index.css:108-117`](../../src/index.css#L108-L117) |
| **Violated Clause / Check ID** | `B04 (v1.3.0) §5.1.1` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Blocking` |
| **Defect Class** | `Broken CSS & Token Resolution` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `src/components/` & `src/index.css` spacing token audit |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R1.1 (#123, merged 2026-12-07)` |
| **Closure Evidence** | `Zero unresolved *-space-* utilities in src/ (PR #123 verified FRACTIONAL_SPACE_HITS=0 and emitted dist CSS; T1 check active at zero baseline via #130)` |
| **Automation Gap** | `Yes — check T1 (token-aware spacing utility resolution), workflow verify (Active via #130)` |

**Observed behavior.** `src/index.css` `@theme inline` defines only integer tokens `--spacing-space-{1,2,3,4,5,6,8,11,12,16}`. Fractional classes `gap-space-1.5` and `px-space-2.5` generate no Tailwind v4 utility rules, leaving Omnisearch result text flush against hover fills with zero vertical spacing between rows.

**Evidence — Result.** Computed styles on live Omnisearch items: `paddingLeft: 0px`, `paddingRight: 0px`, `gap: normal`.

**Evidence — Method.** Live Chromium computed-style inspection on Omnisearch plus source check of `@theme inline` definitions in `src/index.css:108-117`.

**Evidence — Subject.** [`WorkbenchSidebar.tsx:775`](../../src/components/WorkbenchSidebar.tsx#L775), [`L799`](../../src/components/WorkbenchSidebar.tsx#L799), [`L885`](../../src/components/WorkbenchSidebar.tsx#L885); [`WorkbenchPreflightPanel.tsx:132`](../../src/components/WorkbenchPreflightPanel.tsx#L132); [`src/index.css:108-117`](../../src/index.css#L108-L117) at commit `4bc3100`.

**Reproduction.** Open Workspace or Editor Omnisearch in any viewport/theme at commit `4bc3100`, enter a query matching multiple items, and inspect computed `paddingLeft`, `paddingRight`, and `gap` on result buttons.

**Recommended fix.** Replace `gap-space-1.5` with `gap-space-1` or `gap-space-2`, and replace `px-space-2.5` with `px-space-2` or `px-space-3` (`R1.1`), backed by token-aware check `T1`.

---

#### PW-INSP-20261207-F02 — Mobile `320 px` reflow clipping and horizontal overflow on Workspace home

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F02` |
| **Affected Item** | [`src/components/WorkspaceLibraryTable.tsx:96,186-209,349,363`](../../src/components/WorkspaceLibraryTable.tsx#L96), [`src/components/WorkspaceLaunchpadHeader.tsx:355-386,409`](../../src/components/WorkspaceLaunchpadHeader.tsx#L355-L386) |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.1.2`, `D03 (v2.2.0) §5.1.2` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Blocking` |
| **Defect Class** | `Clipping & Overflow` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `320×640` Compact reflow floor on Workspace Home |
| **Protected / Finalized Area** | `Yes — Protected-Area Authorization granted 2026-12-07 17:55 UTC on #136, limited to WorkspaceLaunchpadHeader.tsx and WorkspaceLibraryTable.tsx (ARCHITECTURE.md §5); the c6f498b re-verification was read-only and edited neither component` |
| **Remediation PR** | `R6.1 (#136 closed; PR #146 merged 2026-12-07T18:23:24Z as 7f5c93c)` |
| **Closure Evidence** | [Gemini Task, 2026-12-09 WITA](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860) confirmed D02/D03 clipping and containment criteria: 0 px hero protrusion, readable 83.64 px placeholder in 110 px CSS content with actual Tab/pointer access, Clear fully contained in 286 px strip, 44×44 px Actions inside 44 px cell; all five widths pass. [T4 #166](https://github.com/Irvantri-Standards/standards-pageworks/pull/166) merged; [main/live smoke](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) 20/20 pass at `f93bdfe` (86 px native text/viewport at 320 px). G03 §§5.6.4, 5.7.5, 5.10.3–5.10.5, 5.11.1 satisfied for F02. |
| **Automation Gap** | Resolved — `T4` (PR-blocking `e2e`) strengthened for all four F02 conditions by [#166](https://github.com/Irvantri-Standards/standards-pageworks/pull/166) / #165; five widths, 20 positive groups and [four negative controls](https://github.com/Irvantri-Standards/standards-pageworks/pull/166#issuecomment-7534235304); zero violations, no ratchet. |

**Observed behavior.** At `4bc3100`, four controls clipped or overflowed at `320×640`: (1) the mobile selection action strip put `Open`, `Duplicate`, `Delete`, and `Clear` (`281 px` total) in a non-wrapping row inside a `276 px` card, clipping `Clear` to `Cle`; (2) in the expanded hero, `Create folio` + `Import folio` protruded past both edges of `Search folios` (`278 px`); (3) in the scrolled `56 px` `Topbar`, `grid-cols-[minmax(max-content,1fr)_minmax(0,36rem)_minmax(max-content,1fr)]` compressed center search to `~65 px` (`Se`); (4) the `table-fixed` Actions `<th>` (`44 px` total, `36 px` inner width) overflowed by `8 px` because of the `44 px` `⋮` button inside.

**OpenCode re-verification at `c6f498b` (2026-12-08).** Expected versus actual at `320×640`; the `359/360` and `479/480` boundary pairs were also swept. Measurements are live DOM values from the deployed build whose `/build-info.json` matched `c6f498b` exactly.

| # | Sub-defect (criterion) | Expected | Actual measurement at `320×640` | Result |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Expanded hero CTA/search alignment (`D02 (v2.1.0) §5.1.2`) | CTA group does not protrude past the search field; no horizontal overflow | Search field `x=16.00`, width `278.00 px`, right `294.00`; `Create folio` and `Import folio` each `x=16.00`, width `278.00 px`, right `294.00` → `0 px` protrusion. `documentElement.scrollWidth = 320 px`; `#main-workspace.scrollWidth/clientWidth = 310/310 px`. At `360`: search `318 px` and CTA group `318 px` (`16→334`), `0 px` protrusion. | `Pass` |
| 2 | Collapsed sticky search text and reachability (`D02 (v2.1.0) §5.1.2`) | Placeholder readable; search reachable by pointer and keyboard | Collapsed field `122.00 px` wide × `40.00 px` tall; input `120.00 px` wide (client `100 px`), padding `12/8 px` → `100 px` content. `Search folios` renders `83.64 px` → `16.36 px` spare, fully visible (element capture confirms). `elementFromPoint(center)` hit `input#library-search`; `input.focus()` made it `document.activeElement`. At `359/360`: content `139/140 px`; at `479/480`: `259/184 px` (icon inset returns at `480`). | `Pass` |
| 3 | Selected folio `Clear` wrapping/clipping (`D02 (v2.1.0) §5.1.2`) | `Clear` fully inside the strip; no horizontal clip | Strip `x=17.00–293.00` (`276 px`), inner button box `x=33.00–277.00` (`244 px`). `Open` `33→91.31`, `Duplicate` `99.31→185.83`, `Delete` `193.83→259.08` on row 1; `Clear` wraps to row 2 at `33→80.09` (`44 px` tall), fully inside the strip; `0 px` clip; `scrollWidth = 320 px`. At `359/360` all four fit one row (`Clear` right `314.17` inside box right `314.17`); at `479/480` right `436/437` inside `436/437`. | `Pass` |
| 4 | Row `Actions` button containment (`D03 (v2.2.0) §5.1.2`) | Button stays inside its `<th>`/cell inner box | Actions `<th>` `52.00 px` wide with `padding-right: 8 px` → `44.00 px` content box; button `44.00 × 44.00 px` at `x=241.00–285.00`, right edge equal to the content-box right edge (`delta 0.00 px`); `td` `52 px` with the same `8 px` padding; `0 px` overflow at `359/360/479/480`. | `Pass` |

**Independent confirmation and merged gate.** [Gemini Task](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860) confirmed all four original conditions at `c6f498b`; 0 px protrusion, 83.64 px placeholder within 110 px CSS content plus actual keyboard Tab and pointer reachability, 0 px selection clipping in 286 px strip, 44×44 px Actions in a 44 px content box (0 px overflow). [Main live smoke](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) at `f93bdfe` confirmed 20/20 groups, including actual 86 px native editor and 86 px text at 320 px. RV01 and RV02 resolved; no Accepted Risk or waiver.

*Residual notes.* (a) The collapsed search field remains `40 px` tall at compact widths, below the `44 px` `D03 (v2.2.0) §5.1.2` compact floor; that pre-existing control-sizing gap is already tracked as `F12` (`40 px` scrolled search) and is not a new F02 clipping regression. (b) `Clear` wrapping to a second row at `320 px` is compliant reflow (`flex-wrap`), not clipping; all four actions remain fully visible and at least `44 px` tall. (c) A `200%` root-font proxy at `320/360/480 px` kept `documentElement.scrollWidth` equal to the viewport and the hero controls inside `#main-workspace`; text-only browser zoom was not separately exercised.

**Evidence — Result.** At `4bc3100`: `281 px` action strip inside a `276 px` container (`Cle` clip); `~65 px` scrolled search (`Se`); `44 px` button inside a `36 px` inner `<th>` (`8 px` overflow). At `c6f498b`: all four sub-defects measured resolved — `0 px` hero CTA protrusion; collapsed search `120 px` input (`100 px` content) with the full `83.64 px` placeholder and working focus; `Clear` wrapped fully inside the `276 px` strip; `44 px` button inside a `44 px` inner cell (`0 px` overflow). Independent reviewer confirmation is recorded [here](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860); [merged T4 verification](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) completes the automation requirement.

**Evidence — Method.** Live Playwright-bundled Chromium `159.0.8154.6` DOM bounding-box, computed-style, ancestor-clip, `elementFromPoint`, and programmatic-focus inspection at `320×640`, `359×640`, `360×640`, `479×640`, and `480×640` against the deployed `c6f498b` build. Independent Gemini CDP Chromium 156.0.8078.73 on Linux used six synthetic folios and actual Tab traversal; CI/live smoke on f93bdfe uses Chromium 159.0.8154.6 with native UA editor/placeholder geometry (see §2).

**Evidence — Subject.** [`WorkspaceLibraryTable.tsx:96`](../../src/components/WorkspaceLibraryTable.tsx#L96), [`L186-L209`](../../src/components/WorkspaceLibraryTable.tsx#L186-L209), [`L349`](../../src/components/WorkspaceLibraryTable.tsx#L349), [`L363`](../../src/components/WorkspaceLibraryTable.tsx#L363); [`WorkspaceLaunchpadHeader.tsx:355-386`](../../src/components/WorkspaceLaunchpadHeader.tsx#L355-L386), [`L409`](../../src/components/WorkspaceLaunchpadHeader.tsx#L409) at commit `4bc3100`; live build `c6f498bf0a758b4d1fd744ec5cfc123b0a2c75d4` (`c6f498b`) at `https://standards-pageworks.haryirfantri.workers.dev/`.

**Reproduction.** Seed two synthetic folios into `localStorage["pageworks-workspace-library-v1"]`, open Workspace Home at `320×640`, select a folio row to trigger the mobile action strip, scroll past the hero to engage the sticky `Topbar`, and measure `scrollWidth`, bounding boxes, ancestor clip bounds, and focus reachability. Repeat at `359/360` and `479/480`.

**Recommended fix.** Implemented in `R6.1` / PR `#146`: `flex-wrap` on the selection action strip; hero search/CTA width alignment at `320 px`; secondary sticky `Topbar` import target hidden below `480 px`; Actions `<th>` sized to `w-[52px] md:w-11`. No further production edit is proposed by this verification; independent confirmation and T4 automation are complete.

---

#### PW-INSP-20261207-F03 — Prose gutter `+` trigger clipped off-screen on `< 640 px` viewports

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F03` |
| **Affected Item** | [`src/components/DocumentEditor.tsx:866`](../../src/components/DocumentEditor.tsx#L866), [`src/components/DocumentSectionPanels.tsx:1085`](../../src/components/DocumentSectionPanels.tsx#L1085) |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.1.2`, `B04 (v1.3.0) §5.1.4` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Clipping & Overflow` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `390×844` Compact mobile prose writing surface |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R2.1` ([#269](https://github.com/Irvantri-Standards/standards-pageworks/pull/269), merged 2026-12-12) |
| **Closure Evidence** | `D02 (v2.1.0) §5.1.2`: the trigger lies inside the viewport and its clipping ancestors and opens the menu at 320, 390, 639 and 640 px ([Pilot 1 report](2026-12-16-pilot1-targeted-inspection-report.md), `PAGEWORKS-PILOT1-RERUN-10` on `9152a50`). Its size, 24×24 px (`B04 (v1.3.0) §5.1.4`), stays open under F12; [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/421#issuecomment-8101393108) |
| **Automation Gap** | `Yes — check T4 (compact-viewport control clipping assertion), workflow e2e` |

**Observed behavior.** `<main id="writing-surface">` applies `overflow-hidden px-space-4 sm:px-space-8` (`16 px` left padding below `640 px`), while `#btn-slash-trigger` positions at `absolute -left-7 w-6 h-6` (`left: -28px`), clipping its left half off the viewport.

**Evidence — Result.** `#btn-slash-trigger` bounding rect renders at `x = -12 px` (`w = 24 px`) at `390×844`.

**Evidence — Method.** Live Chromium `getBoundingClientRect()` measurement at `390×844`.

**Evidence — Subject.** [`DocumentEditor.tsx:866`](../../src/components/DocumentEditor.tsx#L866); [`DocumentSectionPanels.tsx:1085`](../../src/components/DocumentSectionPanels.tsx#L1085) at commit `4bc3100`.

**Reproduction.** Open a prose section in `DocumentEditor` at `390×844` and inspect `#btn-slash-trigger` bounding box.

**Recommended fix.** Adjust `#editor-body-wrap` left inset or place the compact trigger inside `<main>` (`left-0` with matching line-number/textarea inset) (`R2.1`).

---

#### PW-INSP-20261207-F04 — Structured document panels waste vertical space, squeeze tables on desktop, and lack mobile card reflow

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F04` |
| **Affected Item** | [`src/components/DocumentCoverPanel.tsx:86`](../../src/components/DocumentCoverPanel.tsx#L86), [`src/components/DocumentStructuredPanels.tsx:40,65,179,312,337-338,486`](../../src/components/DocumentStructuredPanels.tsx#L40) |
| **Violated Clause / Check ID** | `D03 (v2.2.0) §5.3.3`, `B04 (v1.3.0) §5.1.3` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Layout & Alignment Parity` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `1440×900` & `390×844` structured panels |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R2.2` ([#411](https://github.com/Irvantri-Standards/standards-pageworks/pull/411), merged 2026-12-26) |
| **Closure Evidence** | `D03 §5.3.3` and `B04 §5.1.3`: no horizontal scrolling in either panel at 1440, 768, 390 and 320 px, rows are cards below 768 px, and the add buttons sit 16 px below the rows (live at `09d2b4ed10ff5e7c4f71bbca1890d9594dee9805`); [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/415#issuecomment-8099874551) |
| **Automation Gap** | `No — layout parity & visual table structure reviewed manually in R2.2` |

**Observed behavior.** `mx-1 sm:mx-9` adds `72 px` horizontal inset (`520 px` card, `460 px` inner table vs `592 px` prose header), squeezing the 6-column `min-w-[580px]` `Revision History` table so `Summary of changes` crushes to `80 px` (`"Initial app"`) and `Approver` clips (`"Approv"` / `"Hary I"`), while `flex-1` pins `+ Add` buttons at `y = 815 px` leaving a `~400–500 px` vertical gap, and `< 768 px` viewports force horizontal scrolling instead of card reflow.

**Evidence — Result.** Card width `520 px`, inner table `460 px`, `Summary of changes` `80 px`, `+ Add` pinned at `y = 815 px` (`~400–500 px` empty gap); horizontal scroll on `< 768 px`.

**Evidence — Method.** Live Chromium DOM bounding-box inspection at `1440×900` and `390×844`.

**Evidence — Subject.** [`DocumentCoverPanel.tsx:86`](../../src/components/DocumentCoverPanel.tsx#L86); [`DocumentStructuredPanels.tsx:40`](../../src/components/DocumentStructuredPanels.tsx#L40), [`L65`](../../src/components/DocumentStructuredPanels.tsx#L65), [`L179`](../../src/components/DocumentStructuredPanels.tsx#L179), [`L312`](../../src/components/DocumentStructuredPanels.tsx#L312), [`L337-L338`](../../src/components/DocumentStructuredPanels.tsx#L337-L338), [`L486`](../../src/components/DocumentStructuredPanels.tsx#L486) at commit `4bc3100`.

**Reproduction.** Open `Revision History` and `Distribution List` sections in `DocumentEditor` at `1440×900` and `390×844`.

**Recommended fix.** Remove `mx-1 sm:mx-9`, change `flex-1` table wrappers to content-sized, widen/stack `Summary of changes`, and implement `< 768 px` compact card reflow (`R2.2`).

---

#### PW-INSP-20261207-F05 — `All statuses` dropdown clips the 7th status (`Deprecated`) in half

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F05` |
| **Affected Item** | [`src/components/CustomSelect.tsx:182`](../../src/components/CustomSelect.tsx#L182) |
| **Violated Clause / Check ID** | `D03 (v2.2.0) §5.2.6` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Clipping & Overflow` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `1440×900` Workspace Folios filter dropdown |
| **Protected / Finalized Area** | `No — the fix changed only WorkspaceHome.tsx; CustomSelect.tsx is unchanged` |
| **Remediation PR** | `R6.2` ([#412](https://github.com/Irvantri-Standards/standards-pageworks/pull/412), merged 2026-12-26) |
| **Closure Evidence** | `D03 §5.2.6`: with one folio, all 7 options are fully visible by hit test at 1440 px in Light, Irvantri and Dark and at 1280 px in Light (live at `09d2b4ed10ff5e7c4f71bbca1890d9594dee9805`). Evidence [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/415#issuecomment-8099874551); automated check in `e2e` since [#418](https://github.com/Irvantri-Standards/standards-pageworks/pull/418) (`G03 (v1.3.0) §5.10.3`) |
| **Automation Gap** | `Yes — check T4 (custom listbox option visibility check), workflow e2e` |

**Observed behavior.** `max-h-64` (`256 px`) is shorter than 7 options (`All statuses` + 6 `C02` statuses × `30 px` + `12 px` padding + `12 px` gaps), slicing `"Deprecated"` horizontally across the bottom edge at `1440×900`.

**Correction on 2026-12-26.** The height of the list was not the cause. `overflow-clip` on the workspace card in `WorkspaceHome.tsx` cut off the open list when few folios were shown. At `5371ee5`, raising the height to 320 px changed nothing.

**Evidence — Result.** Container `max-height: 256px` clips option 7 (`"Deprecated"`) horizontally mid-line at `1440×900`.

**Evidence — Method.** Live Chromium visual & DOM rect measurement on `All statuses` dropdown at `1440×900`.

**Evidence — Subject.** [`CustomSelect.tsx:182`](../../src/components/CustomSelect.tsx#L182) at commit `4bc3100`.

**Reproduction.** Open Workspace Home at `1440×900` and click the `All statuses` dropdown.

**Recommended fix.** Increase `max-h-64` to `max-h-72` or `max-h-80` so all 7 standard options fit cleanly without scrolling on desktop (`R6.2` after Protected-Area Authorization).

---

#### PW-INSP-20261207-F06 — Storage error alert clips the bottom `~36 px` of active views

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F06` |
| **Affected Item** | [`index.html:20`](../../index.html#L20), [`src/App.tsx:387-401`](../../src/App.tsx#L387-L401), [`src/components/WorkspaceHome.tsx:647`](../../src/components/WorkspaceHome.tsx#L647), [`src/components/DocumentEditor.tsx:736`](../../src/components/DocumentEditor.tsx#L736), [`src/components/PresentationEditor.tsx:547`](../../src/components/PresentationEditor.tsx#L547) |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.4.1` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Clipping & Overflow` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `#root` viewport shell height allocation |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R1.2 (#138, merged 2026-12-07)` |
| **Closure Evidence** | `D02 (v2.1.0) §5.4.1 satisfied: root shells in WorkspaceHome.tsx, DocumentEditor.tsx, and PresentationEditor.tsx replaced h-screen with flex-1 min-h-0 (H_SCREEN_HITS=0 across all three views; PR #138 verified with npm run check and Playwright E2E)` |
| **Automation Gap** | `No — covered by R1.2 regression check; optional e2e banner height assertion` |

**Observed behavior.** `#root` is `h-screen overflow-hidden flex flex-col`. When `storageError` renders above a view, child shells still declare `h-screen` instead of `flex-1 min-h-0`, pushing their bottom `~36 px` (including editor sidebar footers) past `#root`'s clipped bottom edge.

**Evidence — Result.** `~36 px` bottom viewport clipping of active view shells when storage alert banner renders.

**Evidence — Method.** CSS class and DOM height/overflow inspection of `#root` and active view shells at `4bc3100`.

**Evidence — Subject.** [`index.html:20`](../../index.html#L20); [`App.tsx:387-401`](../../src/App.tsx#L387-L401); [`WorkspaceHome.tsx:647`](../../src/components/WorkspaceHome.tsx#L647); [`DocumentEditor.tsx:736`](../../src/components/DocumentEditor.tsx#L736); [`PresentationEditor.tsx:547`](../../src/components/PresentationEditor.tsx#L547) at commit `4bc3100`.

**Reproduction.** Trigger `storageError` above `WorkspaceHome`, `DocumentEditor`, or `PresentationEditor` and measure footer visibility relative to `#root` bottom.

**Recommended fix.** Replace `h-screen` on `WorkspaceHome`, `DocumentEditor`, and `PresentationEditor` root shells with `flex-1 min-h-0` (`R1.2`).

---

#### PW-INSP-20261207-F07 — Mobile preview drawer crushes `<` / `>` controls and truncates `Page 4 of 7`

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F07` |
| **Affected Item** | [`src/components/A4PreviewPane.tsx:289-325`](../../src/components/A4PreviewPane.tsx#L289-L325), [`src/components/PresentationEditor.tsx:865-903`](../../src/components/PresentationEditor.tsx#L865-L903) |
| **Violated Clause / Check ID** | `B04 (v1.3.0) §5.1.4`, `D03 (v2.2.0) §5.1.2` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Control Sizing & Touch Targets` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `390×844` mobile preview drawer stage bar |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R3.1` ([#413](https://github.com/Irvantri-Standards/standards-pageworks/pull/413), merged 2026-12-26) |
| **Closure Evidence** | `B04 §5.1.4` and `D03 §5.1.2`: labels are complete and the arrows are 44×44 px at 390 and 320 px, in both editors (live at `09d2b4ed10ff5e7c4f71bbca1890d9594dee9805`). Evidence [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/415#issuecomment-8099874551); automated check in `e2e` since [#418](https://github.com/Irvantri-Standards/standards-pageworks/pull/418) (`G03 (v1.3.0) §5.10.3`) |
| **Automation Gap** | `Yes — check T4 (compact preview drawer control sizing & overflow check), workflow e2e` |

**Observed behavior.** Inside the `302 px` mobile drawer (`390×844`), `Previous page` and `Next page` chevrons shrink to `16×24 px` and `Page 4 of 7` truncates to `Page ...`.

**Evidence — Result.** Live dimensions inside `302 px` drawer: chevrons `16×24 px`; pagination label truncated to `Page ...`.

**Evidence — Method.** Live Chromium bounding-box & text-truncation capture at `390×844`.

**Evidence — Subject.** [`A4PreviewPane.tsx:289-325`](../../src/components/A4PreviewPane.tsx#L289-L325); [`PresentationEditor.tsx:865-903`](../../src/components/PresentationEditor.tsx#L865-L903) at commit `4bc3100`.

**Reproduction.** Open Document or Presentation Editor at `390×844`, open the right Preview drawer, and inspect stage header chevrons and pagination counter.

**Recommended fix.** Allow the stage header to wrap cleanly on compact widths (`flex-wrap`) or move `Single` / `Scroll` / `Grid` onto a secondary sub-row so `Page X of Y` never truncates and `<` / `>` meet target sizes (`R3.1`).

---

#### PW-INSP-20261207-F08 — Hovered sidebar actions overlap labels and under-measured probe overflows

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F08` |
| **Affected Item** | [`src/components/DocumentAssetsPanel.tsx:828-829,1388,1407-1460`](../../src/components/DocumentAssetsPanel.tsx#L828-L829), [`src/components/WorkbenchSidebar.tsx:1140,1178`](../../src/components/WorkbenchSidebar.tsx#L1140) |
| **Violated Clause / Check ID** | `—` *(subject-local `DESIGN.md §4` layout & probe parity)* |
| **Severity** | `—` |
| **Classification** | `Observation` |
| **Priority** | `Required` |
| **Defect Class** | `Layout & Alignment Parity` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — Editor sidebar list action overlays |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R1.3 (#139, merged 2026-12-07)` |
| **Closure Evidence** | `DESIGN.md §4 probe/clearance parity satisfied: DocumentAssetsPanel viewExpandedProbeRef synced to md:min-w-[30px] and list action bar moved into flex flow; WorkbenchSidebar Folios row clearance widened from pr-8 to pr-14 md:pr-10 (PR #139 verified with npm run check, T2 272/272, and Playwright E2E)` |
| **Automation Gap** | `No — probe width and hover overlap verified in R1.3` |

**Observed behavior.** (1) `DocumentAssetsPanel` list buttons reserve `pr-10 md:pr-6` (`40 px` / `24 px`) while the `absolute right-0` bar holds `Plus` + `⋮` (`88 px` `< 768 px`, `60 px` `md:`), overlapping figure IDs on hover/focus; (2) `viewExpandedProbeRef` measures `md:min-w-[26px]` instead of rendered `md:min-w-[30px]` (`8 px` under-measurement); (3) `WorkbenchSidebar` Folios list reserves `pr-8` (`32 px`) while `⋮` is `44 px` on mobile, overlapping `StatusBadge`.

**Evidence — Result.** `40 px` / `24 px` padding vs `88 px` / `60 px` overlay; `26 px` probe vs `30 px` rendered (`8 px` delta); `32 px` padding vs `44 px` button.

**Evidence — Method.** Static class and DOM dimension measurement across `DocumentAssetsPanel.tsx` and `WorkbenchSidebar.tsx`.

**Evidence — Subject.** [`DocumentAssetsPanel.tsx:828-829`](../../src/components/DocumentAssetsPanel.tsx#L828-L829), [`L1388`](../../src/components/DocumentAssetsPanel.tsx#L1388), [`L1407-L1460`](../../src/components/DocumentAssetsPanel.tsx#L1407-L1460); [`WorkbenchSidebar.tsx:1140`](../../src/components/WorkbenchSidebar.tsx#L1140), [`L1178`](../../src/components/WorkbenchSidebar.tsx#L1178) at commit `4bc3100`.

**Reproduction.** Hover or focus items in Figures list view or compact Folios sidebar list at commit `4bc3100`.

**Recommended fix.** Sync probe widths to `md:min-w-[30px]`; convert hover action overlays to flex-row or match `pr-*` to actual overlay width (`pr-16` / `pr-12`) (`R1.3`).

---

#### PW-INSP-20261207-F09 — Dark mode `Import folio` button border turns dark-on-dark

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F09` |
| **Affected Item** | [`src/index.css:721,738-754,938-942`](../../src/index.css#L721) |
| **Violated Clause / Check ID** | `B02 (v2.3.0) §5.7` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Accessibility & Focus` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — Dark theme (`1440×900`) Launchpad hero surface |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R1.4 (#137, merged 2026-12-07)` |
| **Closure Evidence** | `B02 (v2.3.0) §5.7 non-text contrast (>= 3.0:1) satisfied: .dark .pw-lp overrides --lp-outline-hero via color-mix(in oklab, var(--is-color-text-primary) 45%, transparent); T3/theme-contrast failing pairs shrank 2 -> 1 (dark:--lp-outline-hero/--lp-bg-hero passes in check:static and 8619b54 Playwright re-verification; baseline tighten tracked as O12)` |
| **Automation Gap** | `Yes — check T3 (theme contrast pair check across Light, Irvantri, and Dark), workflow verify (Active via #130; failing pairs shrank 2 -> 1; tighten baseline via O12 / R7.1)` |

**Observed behavior.** `.pw-lp` defines `--lp-outline-hero` via `--is-color-text-inverse`, which flips to `#0B1120` in `[data-theme="dark"]`. Because `.dark .pw-lp` omits a `--lp-outline-hero` override, `Import folio` renders a faint `#0B1120` border against the `#163058` hero backdrop.

**Evidence — Result.** Live Dark mode hero outline computes `#0B1120` border on `#163058` surface.

**Evidence — Method.** Live Chromium computed-style inspection in Dark theme at `1440×900` plus CSS selector inspection in `src/index.css`.

**Evidence — Subject.** [`src/index.css:721`](../../src/index.css#L721), [`L738-L754`](../../src/index.css#L738-L754), [`L938-L942`](../../src/index.css#L938-L942) at commit `4bc3100`.

**Reproduction.** Switch theme to `Dark` on Workspace Home (`1440×900`) and inspect `Import folio` border color against hero surface.

**Recommended fix.** Override `--lp-outline-hero: color-mix(in oklab, var(--is-color-text-primary) 45%, transparent);` inside `.dark .pw-lp` (`R1.4`), guarded by `T3`.

---

#### PW-INSP-20261207-F10 — Keyboard accessibility defects (unassociated labels, missing dialog trap, suppressed focus rings)

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F10` |
| **Affected Item** | [`src/components/PresentationEditor.tsx:655-719,777-837`](../../src/components/PresentationEditor.tsx#L655-L719), [`src/components/AssetInspectDialog.tsx:97-107`](../../src/components/AssetInspectDialog.tsx#L97-L107), [`src/components/WorkspaceAssetsView.tsx:538`](../../src/components/WorkspaceAssetsView.tsx#L538), [`src/components/DocumentAssetsPanel.tsx:1045`](../../src/components/DocumentAssetsPanel.tsx#L1045) |
| **Violated Clause / Check ID** | `D03 (v2.2.0) §5.2.1`, `§5.6.1`; `D04 (v2.0.0) §5.2.1`–`§5.2.4` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Blocking` *(elevated from initial `P1` under `G03 §5.5.2`: inaccessible primary keyboard and assistive-technology operation)* |
| **Defect Class** | `Accessibility & Focus` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — Keyboard & ARIA accessibility audit |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `R3.2 (#125, merged 2026-12-07)` |
| **Closure Evidence** | `All 8 PresentationEditor labels wired with unique htmlFor/id, AssetInspectDialog migrated to native <dialog>.showModal() (T5 active via #130: 7 Tab stops + Escape focus restore), and inline rename inputs use solid 2px FOCUS_RING (0 focus:outline-none hits)` |
| **Automation Gap** | `Yes — check T5 (dialog Tab focus-trap & return-focus assertion), workflow e2e (Active via #130)` |

**Observed behavior.** (1) All 8 inputs/textareas in `PresentationEditor` (`Title`, `Identifier`, `Owner`, `Version`, `Issue date`, `Footer attribution`, `Body`, `Speaker notes`) have `<label>` elements lacking `htmlFor` and inputs lacking `id` / `aria-label`; (2) `AssetInspectDialog` uses `<div role="dialog" aria-modal="true">` without a Tab focus trap, letting Tab focus escape behind the backdrop; (3) inline figure rename inputs apply `focus:outline-none` without a 2 px focus-ring replacement.

**Evidence — Result.** `8` unassociated `<label>`/control pairs in `PresentationEditor`; `Tab` escapes `AssetInspectDialog` to background DOM; `outline: none` without replacement ring on inline rename inputs.

**Evidence — Method.** JSX DOM attribute inspection and keyboard `Tab` walk at commit `4bc3100`.

**Evidence — Subject.** [`PresentationEditor.tsx:655-719`](../../src/components/PresentationEditor.tsx#L655-L719), [`L777-L837`](../../src/components/PresentationEditor.tsx#L777-L837); [`AssetInspectDialog.tsx:97-107`](../../src/components/AssetInspectDialog.tsx#L97-L107); [`WorkspaceAssetsView.tsx:538`](../../src/components/WorkspaceAssetsView.tsx#L538); [`DocumentAssetsPanel.tsx:1045`](../../src/components/DocumentAssetsPanel.tsx#L1045) at commit `4bc3100`.

**Reproduction.** Open `PresentationEditor` (Deck/Slide fields), open `AssetInspectDialog` and press `Tab` repeatedly, and trigger inline figure rename in `WorkspaceAssetsView` or `DocumentAssetsPanel`.

**Recommended fix.** Wire `htmlFor`/`id` pairs across `PresentationEditor`, migrate `AssetInspectDialog` to `<dialog>.showModal()`, and replace `focus:outline-none` on inline rename inputs with `FOCUS_RING` (`R3.2`), verified by `T5` and `H01 §5.8.1` manual spot check.

---

#### PW-INSP-20261207-F11 — Left vs. right sidebar structure and `PresentationOutlineRail` bottom CTA parity break

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F11` |
| **Affected Item** | [`src/components/WorkbenchSidebar.tsx:431,758`](../../src/components/WorkbenchSidebar.tsx#L431), [`src/components/WorkbenchRightSidebar.tsx:75,269,439-465`](../../src/components/WorkbenchRightSidebar.tsx#L75), [`src/components/DocumentOutlineRail.tsx:275-286,323-335`](../../src/components/DocumentOutlineRail.tsx#L275-L286), [`src/components/PresentationOutlineRail.tsx:114-123,230-239`](../../src/components/PresentationOutlineRail.tsx#L114-L123) |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.4.1` *(and `DESIGN.md §4` Editor Sidebar Parity)* |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Layout & Alignment Parity` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Open` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — Left vs right editor workbench sidebar parity |
| **Protected / Finalized Area** | `Yes — Protected-Area Authorization: pending (for PresentationOutlineRail.tsx, ARCHITECTURE.md §5)` |
| **Remediation PR** | `R3.3` (`—`) |
| **Closure Evidence** | `—` |
| **Automation Gap** | `No — cross-rail structural parity verified via R3.3 visual/DOM review` |

**Observed behavior.** (1) Expanded left rail shrinks to `w-[48px]` with `pl-[10px] pr-[2px]` and no `border-r`, whereas collapsed left and both right rail states enforce `56 px` divided rails; (2) right sidebar renders `#right-panel-footer` (`48.6 px`) across all tabs while left `Updated` footer (`39 px`) only renders inside `Outline`/`Slides` and shifts `x = 16` → `x = 64` mobile; (3) `PresentationOutlineRail` uses an inline `19 px` `+ Add` instead of a sticky bottom `Add slide` CTA matching `Add section`.

**Evidence — Result.** Expanded left rail `48 px` (no `border-r`) vs `56 px`; left footer `39 px` (vanishes on 4 tabs) vs persistent right `#right-panel-footer` `48.6 px`; `19 px` inline `+ Add` slide trigger.

**Evidence — Method.** Live Chromium box measurements and JSX structure inspection across sidebar components.

**Evidence — Subject.** [`WorkbenchSidebar.tsx:431,758`](../../src/components/WorkbenchSidebar.tsx#L431); [`WorkbenchRightSidebar.tsx:75,269,439-465`](../../src/components/WorkbenchRightSidebar.tsx#L75); [`DocumentOutlineRail.tsx:275-286,323-335`](../../src/components/DocumentOutlineRail.tsx#L275-L286); [`PresentationOutlineRail.tsx:114-123,230-239`](../../src/components/PresentationOutlineRail.tsx#L114-L123) at commit `4bc3100`.

**Reproduction.** Open `DocumentEditor` and `PresentationEditor` at `1440×900` and switch across all left and right sidebar tabs.

**Recommended fix.** Restore `w-14` (`56 px`) + `border-r` on expanded left rail, hoist persistent `h-[48px]` `Updated` footer into `WorkbenchSidebar`, and add sticky bottom `Add slide` CTA to `PresentationOutlineRail` (`R3.3` after Protected-Area Authorization).

---

#### PW-INSP-20261207-F12 — Controls failing WCAG `24 px` minimum or Irvantri desktop `30 / 36 / 44 px` / mobile `44 px` height tiers

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F12` |
| **Affected Item** | Controls across [`src/App.tsx`](../../src/App.tsx), [`PresentationOutlineRail.tsx`](../../src/components/PresentationOutlineRail.tsx), [`DocumentSectionPanels.tsx`](../../src/components/DocumentSectionPanels.tsx), [`DocumentExportPanel.tsx`](../../src/components/DocumentExportPanel.tsx), [`PresentationExportPanel.tsx`](../../src/components/PresentationExportPanel.tsx), [`A4PreviewPane.tsx`](../../src/components/A4PreviewPane.tsx), [`PresentationEditor.tsx`](../../src/components/PresentationEditor.tsx), [`WorkspaceHome.tsx`](../../src/components/WorkspaceHome.tsx), [`WorkbenchSidebar.tsx`](../../src/components/WorkbenchSidebar.tsx), [`WorkbenchRightSidebar.tsx`](../../src/components/WorkbenchRightSidebar.tsx), [`DocumentAssetsPanel.tsx`](../../src/components/DocumentAssetsPanel.tsx), [`WorkspaceAssetsView.tsx`](../../src/components/WorkspaceAssetsView.tsx), [`DocumentStructuredPanels.tsx`](../../src/components/DocumentStructuredPanels.tsx), [`DocumentEditor.tsx`](../../src/components/DocumentEditor.tsx), [`WorkspaceLaunchpadHeader.tsx`](../../src/components/WorkspaceLaunchpadHeader.tsx), [`EditorSidebarChrome.tsx`](../../src/components/EditorSidebarChrome.tsx), [`DocumentOutlineRail.tsx`](../../src/components/DocumentOutlineRail.tsx), [`AssetPickerPopover.tsx`](../../src/components/AssetPickerPopover.tsx), and [`WorkbenchPreflightPanel.tsx`](../../src/components/WorkbenchPreflightPanel.tsx) |
| **Violated Clause / Check ID** | `B04 (v1.3.0) §5.1.4`, `D03 (v2.2.0) §5.1.2` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Control Sizing & Touch Targets` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Open` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — Cross-component interactive control sizing (`§3A`–`§3B`) |
| **Protected / Finalized Area** | `Yes — Protected-Area Authorization: pending (for sub-items inside WorkspaceLaunchpadHeader.tsx and PresentationOutlineRail.tsx)` |
| **Remediation PR** | `R4` (protected sub-items split to `R3.3`, `R6.1`) |
| **Closure Evidence** | `—` |
| **Automation Gap** | `No — CSS class tiers and live heights checked across R4` |

**Observed behavior.** Non-exempt standalone controls fall below WCAG 2.2 `2.5.8` `24 px` (note: inline prose links and controls meeting WCAG spacing exceptions remain governed strictly by Irvantri's stricter `30 / 36 / 44 px` desktop tiers and `44 px` mobile floor):

| File & Line(s) | Control | Coded / Measured Size | Standard Gap |
| :--- | :--- | :--- | :--- |
| [`App.tsx:396`](../../src/App.tsx#L396) | Storage alert `Dismiss` | `~18 px` tall | Below WCAG `24 px`, desktop `30 px`, mobile `44 px` |
| [`PresentationOutlineRail.tsx:119`](../../src/components/PresentationOutlineRail.tsx#L119) | `+ Add` slide button | `~19 px` tall (`py-0.5`) | Below WCAG `24 px`, desktop `30 px`, mobile `44 px` |
| [`DocumentSectionPanels.tsx:878,893`](../../src/components/DocumentSectionPanels.tsx#L878) | Prose notice `Dismiss` | `~19 px` tall (`py-0.5`) | Below WCAG `24 px`, desktop `30 px`, mobile `44 px` |
| [`DocumentExportPanel.tsx:393`](../../src/components/DocumentExportPanel.tsx#L393), [`PresentationExportPanel.tsx:165`](../../src/components/PresentationExportPanel.tsx#L165) | Warning banner `Preflight` | `~19 px` tall (`py-0.5`) | Below WCAG `24 px`, desktop `30 px`, mobile `44 px` |
| [`DocumentSectionPanels.tsx:927-963`](../../src/components/DocumentSectionPanels.tsx#L927-L963) | Prose `Insert` (`Table`, `Figure`, `Callout`, `Cross-ref`, `Sign-off`) | `23 px` tall (`py-1`) | Below WCAG `24 px`, desktop `30 px`, mobile `44 px` |
| [`A4PreviewPane.tsx:342`](../../src/components/A4PreviewPane.tsx#L342), [`PresentationEditor.tsx:921`](../../src/components/PresentationEditor.tsx#L921) | `Single` / `Scroll` / `Grid` buttons | `22.5 px` tall (`py-[3px]`) | Below WCAG `24 px`, desktop `30 px`, mobile `44 px` |
| [`A4PreviewPane.tsx:298,321,361`](../../src/components/A4PreviewPane.tsx#L298), [`PresentationEditor.tsx:877,898,940`](../../src/components/PresentationEditor.tsx#L877) | Preview `<` / `>` (`24×24`, `16×24` mobile) & `%` zoom (`24.5 px`) | `16–24.5 px` | Fails mobile `44 px` floor & desktop `30 px` tier |
| [`WorkspaceHome.tsx:852`](../../src/components/WorkspaceHome.tsx#L852) | `#btn-toggle-workspace-preview` (`<`) | `20×40 px` | Width `< 24 px` WCAG floor; off desktop tiers |
| [`DocumentSectionPanels.tsx:1085`](../../src/components/DocumentSectionPanels.tsx#L1085) | Prose gutter `+` trigger | `24×24 px` | Fails desktop `30 px` & mobile `44 px` |
| [`WorkbenchSidebar.tsx:738`](../../src/components/WorkbenchSidebar.tsx#L738), [`DocumentAssetsPanel.tsx:854`](../../src/components/DocumentAssetsPanel.tsx#L854) | Search clear `×` buttons | `24×24 px` | Fails desktop `30 px` & mobile `44 px` |
| [`WorkbenchRightSidebar.tsx:454`](../../src/components/WorkbenchRightSidebar.tsx#L454) | Right footer folio status button | `24.6 px` tall (`py-0.5`) | Fails desktop `30 px` & mobile `44 px` |
| [`WorkbenchSidebar.tsx:638`](../../src/components/WorkbenchSidebar.tsx#L638) | `Pageworks` back-to-workspace button | `~28 px` (`36 px` via line-height) | Fails mobile `44 px` floor when inside compact drawer |
| [`WorkbenchSidebar.tsx:421,550,656-679,731,944`](../../src/components/WorkbenchSidebar.tsx#L656), [`WorkbenchRightSidebar.tsx:164,360-373`](../../src/components/WorkbenchRightSidebar.tsx#L360) | Rail icons (`36×36`), Theme/Pin/Close (`32×32`), Omnisearch (`36 px`), `Edit metadata` (`36 px`) | `32–36 px` (also rendered inside `< 768 px` mobile drawer) | Fails mobile `44 px` floor; `32×32 px` is off desktop `30 / 36 / 44 px` tiers |
| [`DocumentAssetsPanel.tsx:1115-1145,1360`](../../src/components/DocumentAssetsPanel.tsx#L1115), [`WorkspaceAssetsView.tsx:836,891-901,1027-1051`](../../src/components/WorkspaceAssetsView.tsx#L891) | Figure usage chips (`24 / 28 px`), list thumbs (`32 / 40 px`), checkboxes (`16 / 24 px`), filename buttons | `16–40 px` | Fails mobile `44 px` floor and desktop `30 / 36 px` tiers |
| [`DocumentStructuredPanels.tsx:195-285`](../../src/components/DocumentStructuredPanels.tsx#L195-L285) | `Table of Contents` / `List of Figures` / `List of Tables` checkbox rows | No `min-h-space-11` | Inconsistent with `Distribution List` (`L51`), `Revision History` (`L323`), `Back Page` (`L497`) |
| [`DocumentEditor.tsx:918`](../../src/components/DocumentEditor.tsx#L918), [`PresentationEditor.tsx:747`](../../src/components/PresentationEditor.tsx#L747) | `#section-title-input` (`30.8 px`) / `Headline` (`33 px`) | `30.8 px` / `33 px` | Fails mobile `44 px` floor & desktop `36 px` input tier |

Additional off-tier desktop heights (`B04 §5.1.4`: `30 / 36 / 44 px`): `48 px` (`h-12`) hero search/buttons ([`WorkspaceLaunchpadHeader.tsx:360,367,378`](../../src/components/WorkspaceLaunchpadHeader.tsx#L360)); `40 px` (`h-10`) scrolled search ([`L423`](../../src/components/WorkspaceLaunchpadHeader.tsx#L423)); `52 px` compact editor header ([`EditorSidebarChrome.tsx:41`](../../src/components/EditorSidebarChrome.tsx#L41)); `34 px` Create folio items ([`WorkbenchSidebar.tsx:1223,1236`](../../src/components/WorkbenchSidebar.tsx#L1223)) & Figures search ([`DocumentAssetsPanel.tsx:845`](../../src/components/DocumentAssetsPanel.tsx#L845)); `32 px` outline row buttons ([`DocumentOutlineRail.tsx:107,202`](../../src/components/DocumentOutlineRail.tsx#L107), [`PresentationOutlineRail.tsx:183`](../../src/components/PresentationOutlineRail.tsx#L183)) and dead `DocumentSectionChecks.tsx:60,74,104`; `40 px` AssetPicker items ([`AssetPickerPopover.tsx:427`](../../src/components/AssetPickerPopover.tsx#L427)); `28×26 px` row `⋮` buttons ([`DocumentOutlineRail.tsx:237`](../../src/components/DocumentOutlineRail.tsx#L237), [`PresentationOutlineRail.tsx:215`](../../src/components/PresentationOutlineRail.tsx#L215), [`WorkbenchSidebar.tsx:1178`](../../src/components/WorkbenchSidebar.tsx#L1178)); `28 px` Folios selection strip & Preflight `Fix` buttons ([`WorkbenchSidebar.tsx:1001-1033`](../../src/components/WorkbenchSidebar.tsx#L1001), [`WorkbenchPreflightPanel.tsx:77`](../../src/components/WorkbenchPreflightPanel.tsx#L77)).

**Evidence — Result.** `16–40 px` coded/measured control heights across the listed files; off-tier `28`, `32`, `34`, `40`, `48`, `52 px` desktop heights.

**Evidence — Method.** Live Chromium box measurement and exhaustive class inspection across `src/components/` at `4bc3100`.

**Evidence — Subject.** Listed component files and line numbers above at commit `4bc3100`.

**Reproduction.** Render desktop (`1440×900`) and mobile (`390×844`) views and inspect `offsetHeight` / `min-h-*` classes on each control.

**Recommended fix.** Align standard controls to `30 / 36 / 44 px` desktop tiers and `44 px` (`min-h-space-11`) compact mobile floor (`R4`; protected files split to `R3.3` and `R6.1`).

---

#### PW-INSP-20261207-F13 — Mobile touch-target separation `< 12 px` across compact views

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F13` |
| **Affected Item** | [`EditorSidebarChrome.tsx:42,83`](../../src/components/EditorSidebarChrome.tsx#L42), [`WorkspaceLaunchpadHeader.tsx:313,355,428`](../../src/components/WorkspaceLaunchpadHeader.tsx#L313), [`WorkspaceHome.tsx:732`](../../src/components/WorkspaceHome.tsx#L732), [`WorkspaceLibraryToolbar.tsx:85`](../../src/components/WorkspaceLibraryToolbar.tsx#L85), [`WorkspaceLibraryTable.tsx:96`](../../src/components/WorkspaceLibraryTable.tsx#L96), [`WorkspaceAssetsView.tsx:549,624,629,667,732,912,1110`](../../src/components/WorkspaceAssetsView.tsx#L912), [`DocumentAssetsPanel.tsx:677,756,938,1056,1224,1407`](../../src/components/DocumentAssetsPanel.tsx#L1407), [`WorkbenchSidebar.tsx:434,649,994`](../../src/components/WorkbenchSidebar.tsx#L649), [`WorkbenchRightSidebar.tsx:219,353`](../../src/components/WorkbenchRightSidebar.tsx#L353), [`DocumentOutlineRail.tsx:120,145,253`](../../src/components/DocumentOutlineRail.tsx#L120), [`PresentationOutlineRail.tsx:125`](../../src/components/PresentationOutlineRail.tsx#L125), [`DocumentSectionPanels.tsx:919`](../../src/components/DocumentSectionPanels.tsx#L919), [`DocumentExportPanel.tsx:458,635,679,751`](../../src/components/DocumentExportPanel.tsx#L458), [`AssetInspectDialog.tsx:217,320`](../../src/components/AssetInspectDialog.tsx#L320), [`AssetPickerPopover.tsx:177,248,305`](../../src/components/AssetPickerPopover.tsx#L177), [`PreviewZoomBar.tsx:36`](../../src/components/PreviewZoomBar.tsx#L36) |
| **Violated Clause / Check ID** | `B04 (v1.3.0) §5.1.5`, `D04 (v2.0.0) §5.1.3` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Control Sizing & Touch Targets` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Open` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `< 768 px` compact touch-target spacing (`§3C`) |
| **Protected / Finalized Area** | `Yes — Protected-Area Authorization: pending (for WorkspaceLaunchpadHeader.tsx and WorkspaceLibraryTable.tsx)` |
| **Remediation PR** | `R4` (protected sub-items split to `R6.1`) |
| **Closure Evidence** | `—` |
| **Automation Gap** | `No — gap-* utility review on < 768 px containers in R4` |

**Observed behavior.** Adjacent interactive controls on `< 768 px` viewports sit `0–8 px` apart (`gap-0.5`, `gap-space-1`, `gap-space-2`) instead of the mandated `≥ 12 px` (`gap-space-3`) Compact touch separation.

**Evidence — Result.** `0 px`, `2 px`, `4 px`, and `8 px` button gaps across 16 component files on `< 768 px` viewports.

**Evidence — Method.** Tailwind `gap-*` class inspection and compact DOM spacing checks at `390×844` and `320×640`.

**Evidence — Subject.** All 16 component locations listed above at commit `4bc3100`.

**Reproduction.** Open interactive button rows across Workspace Home, Editors, Drawers, and Dialogs at `390×844`.

**Recommended fix.** Enforce `gap-space-3` (`12 px`) between adjacent controls on `< 768 px` (`R4`, with protected rows handled under `R6.1`).

---

#### PW-INSP-20261207-F14 — Non-`4 px` grid spacing, off-scale corner radii, and hardcoded shadows

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F14` |
| **Affected Item** | [`DocumentOutlineRail.tsx:86,107,202`](../../src/components/DocumentOutlineRail.tsx#L107), [`PresentationOutlineRail.tsx:96,183`](../../src/components/PresentationOutlineRail.tsx#L183), [`WorkbenchSidebar.tsx:528,621,758,1075,1140,1223`](../../src/components/WorkbenchSidebar.tsx#L758), [`A4PreviewPane.tsx:235,331,342`](../../src/components/A4PreviewPane.tsx#L331), [`PresentationEditor.tsx:908,921,999`](../../src/components/PresentationEditor.tsx#L908), [`WorkspaceLaunchpadHeader.tsx:33`](../../src/components/WorkspaceLaunchpadHeader.tsx#L33), [`CompactSelectMenu.tsx:202,220`](../../src/components/CompactSelectMenu.tsx#L202), [`DocumentSectionPanels.tsx:1257`](../../src/components/DocumentSectionPanels.tsx#L1257), [`WorkbenchRightSidebar.tsx:233,255,292,340,387-391`](../../src/components/WorkbenchRightSidebar.tsx#L233), [`DocumentAssetsPanel.tsx:1508-1510`](../../src/components/DocumentAssetsPanel.tsx#L1508), [`DocumentEditorOptions.tsx:92-141`](../../src/components/DocumentEditorOptions.tsx#L92-L141), [`PreviewZoomBar.tsx:60`](../../src/components/PreviewZoomBar.tsx#L60), [`WorkspacePreviewRail.tsx:328,370`](../../src/components/WorkspacePreviewRail.tsx#L328), [`DocumentExportPanel.tsx:711`](../../src/components/DocumentExportPanel.tsx#L711), [`src/index.css:921,934,947`](../../src/index.css#L921), plus half-steps in `WorkspaceContextMenu.tsx`, `WorkspaceHome.tsx`, `WorkspaceAssetsView.tsx`, `AssetInspectDialog.tsx`, `AssetPickerPopover.tsx`, `WorkbenchPreflightPanel.tsx`, and `EditorSidebarChrome.tsx` |
| **Violated Clause / Check ID** | `B04 (v1.3.0) §5.1.1`, `§5.2.1`–`§5.2.3` |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Broken CSS & Token Resolution` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Open` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — `4 px` grid, radius scale, and elevation token compliance (`§3D`) |
| **Protected / Finalized Area** | `Yes — Protected-Area Authorization: pending (for PresentationOutlineRail.tsx, CustomSelect.tsx, StatusBadge.tsx)` |
| **Remediation PR** | `R4` (protected sub-items split to `R3.3` / `R6.2` / `O09`) |
| **Closure Evidence** | `—` |
| **Automation Gap** | `Yes — check T2 (4 px grid ratchet with standards-pageworks/scripts/baselines/grid-spacing.json), workflow verify` |

**Observed behavior.** Widespread arbitrary non-`4 px` classes (`px-[7px]`, `pl-[10px] pr-[2px]`, `p-[2px]`, `py-[3px]`, `BAR_EDGE_GAP = 6`), half-step padding/gaps (`px-2.5`, `gap-1.5`, `py-1.5`, `px-1.5`) outside popovers, popover padding deviations vs `DESIGN.md §4` (`p-1.5 gap-0.5`), off-scale radii (`rounded-[2px]`, `rounded-full` toggles/grips/check dots vs square status dots, `8 px` vs `4 px` hero buttons), and custom `shadow-[...]` / `shadow-md` / `shadow-xs` instead of elevation tokens.

**Evidence — Result.** Exact utility matches across all listed files and lines above (`px-[7px]`, `rounded-[2px]`, `shadow-[...]`, etc.).

**Evidence — Method.** Static class scan across `src/components/` and `src/index.css` at commit `4bc3100`.

**Evidence — Subject.** Listed component files and line numbers above at commit `4bc3100`.

**Reproduction.** Inspect JSX utilities and `src/index.css` at cited lines.

**Recommended fix.** Eliminate arbitrary non-`4 px` values, off-scale radii, and non-token shadows (`R4`), gated by shrinking ratchet `T2`.

---

#### PW-INSP-20261207-F15 — Glossary, sentence-case, and OS shortcut violations (`GLOSSARY.md`)

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F15` |
| **Affected Item** | [`WorkbenchSidebar.tsx:103,439,447,747,1052`](../../src/components/WorkbenchSidebar.tsx#L103), [`DocumentEditor.tsx:624,665,677`](../../src/components/DocumentEditor.tsx#L665), [`PresentationEditor.tsx:515`](../../src/components/PresentationEditor.tsx#L515), [`DocumentOutlineRail.tsx:118,251`](../../src/components/DocumentOutlineRail.tsx#L118), [`EditorSidebarChrome.tsx:70`](../../src/components/EditorSidebarChrome.tsx#L70), [`WorkbenchPreflightPanel.tsx:117`](../../src/components/WorkbenchPreflightPanel.tsx#L117), [`DocumentSectionPanels.tsx:705,958`](../../src/components/DocumentSectionPanels.tsx#L958), [`WorkspaceLaunchpadHeader.tsx:539`](../../src/components/WorkspaceLaunchpadHeader.tsx#L539) |
| **Violated Clause / Check ID** | `C02 (v1.4.0) §5.5`, `C03 (v1.0.1) §5.1.2` *(and `GLOSSARY.md §1, §4, §5`)* |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Nomenclature & Terminology` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri |
| **Due Date** | `2026-12-28` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261207-01` — Active UI copy & nomenclature audit (`§4B`) |
| **Protected / Finalized Area** | Yes — [Protected-Area Authorization](https://github.com/Irvantri-Standards/standards-pageworks/issues/419#issuecomment-8101187162) of 2026-12-26 for the import tooltip |
| **Remediation PR** | `R5` ([#414](https://github.com/Irvantri-Standards/standards-pageworks/pull/414) and [#420](https://github.com/Irvantri-Standards/standards-pageworks/pull/420), merged 2026-12-26) |
| **Closure Evidence** | `C02 §5.5`, `C03 §5.1.2` and `GLOSSARY.md`: none of the ten texts remains in the source or was found in both editors and search, and the shortcut follows the system (live at `83112c0a862c3b7848f2acbc97f28c4d415615c4`; Mac simulated); [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/421#issuecomment-8101393108) |
| **Automation Gap** | `Yes — check T6 (extended RETIRED_UI_TERMS guard in scripts/check-static.mjs), workflow verify` |

**Observed behavior.** Ten active UI text violations remain against `GLOSSARY.md` and `C03 §5.1.2` sentence case:

| Location | Current UI Text / Code | Canonical Rule / Replacement |
| :--- | :--- | :--- |
| [`WorkbenchSidebar.tsx:439,447,747`](../../src/components/WorkbenchSidebar.tsx#L747) | Hardcoded `⌘K` | OS-aware `⌘K` / `Ctrl K` (`GLOSSARY.md §4`) |
| [`WorkbenchSidebar.tsx:1052`](../../src/components/WorkbenchSidebar.tsx#L1052), [`DocumentEditor.tsx:665`](../../src/components/DocumentEditor.tsx#L665), [`PresentationEditor.tsx:515`](../../src/components/PresentationEditor.tsx#L515) | `'16:9 Deck'` / `'A4 Document'` | `'Deck'` / `'Document'` (retired `16:9 Deck`; `A4` banned in controls) |
| [`DocumentOutlineRail.tsx:118,251`](../../src/components/DocumentOutlineRail.tsx#L118), [`DocumentEditor.tsx:677`](../../src/components/DocumentEditor.tsx#L677) | `'Front'` / `'Back'` | `'Front sections'` / `'Back sections'` |
| [`EditorSidebarChrome.tsx:70`](../../src/components/EditorSidebarChrome.tsx#L70) | `'Cover and metadata'` / `'Deck settings'` | `'Cover'` / `'Deck settings'` (or `'Deck'`) |
| [`WorkbenchSidebar.tsx:103`](../../src/components/WorkbenchSidebar.tsx#L103) | `'Clauses & Tables'` | `'Clauses & tables'` (sentence case, `C03 §5.1.2`) |
| [`DocumentEditor.tsx:624`](../../src/components/DocumentEditor.tsx#L624) | `'Insert Table'` | `'Insert table'` |
| [`WorkbenchPreflightPanel.tsx:117`](../../src/components/WorkbenchPreflightPanel.tsx#L117) | `'Open Export'` | `'Open export'` |
| [`DocumentSectionPanels.tsx:958`](../../src/components/DocumentSectionPanels.tsx#L958) | `'Cross-ref'` | `'Cross-reference'` (`GLOSSARY.md §5`) |
| [`DocumentSectionPanels.tsx:705`](../../src/components/DocumentSectionPanels.tsx#L705) | `'Landscape table ({landscape})'` | `'Landscape table'` (no syntax in label) |
| [`WorkspaceLaunchpadHeader.tsx:539`](../../src/components/WorkspaceLaunchpadHeader.tsx#L539) | `title="Import .pageworks.json, ..."` | Keep `.pageworks.json` out of control tooltips if strictly enforced (`GLOSSARY.md §1`) |

**Evidence — Result.** Literal strings verified at all 10 locations above.

**Evidence — Method.** Static string inspection of `src/components/` against `GLOSSARY.md` and `C03 §5.1.2`.

**Evidence — Subject.** Cited component lines at commit `4bc3100`.

**Reproduction.** Inspect rendered labels or source string literals at cited lines.

**Recommended fix.** Replace retired terms, apply sentence case, make `⌘K` / `Ctrl K` OS-aware (`R5`), and extend `RETIRED_UI_TERMS` in `scripts/check-static.mjs` (`T6`).

---

### 5.2 Advisory Observations Summary

| Finding ID | Affected Item | Defect Class | Evidence Grade | Assigned Owner | Due Date | Status | Summary |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-O01` | [`src/index.css:957-961`](../../src/index.css#L957-L961), [`DocumentAssetsPanel.tsx:865`](../../src/components/DocumentAssetsPanel.tsx#L865) | `Layout & Alignment Parity` | `Measured` | Hary Irfantri | `2027-01-06` | `Accepted Risk` | `scrollbar-gutter: stable` leaves `~10 px` uncompensated right drift (`20 px` vs `30 px` A4 preview margin; `581.6 px` vs `592 px` canvas; `DocumentAssetsPanel` jumps on `auto`) |
| `PW-INSP-20261207-O02` | [`WorkbenchSidebar.tsx`](../../src/components/WorkbenchSidebar.tsx), [`A4PreviewPane.tsx:289`](../../src/components/A4PreviewPane.tsx#L289), [`PresentationEditor.tsx:865`](../../src/components/PresentationEditor.tsx#L865), [`PreviewZoomBar.tsx:36`](../../src/components/PreviewZoomBar.tsx#L36) | `Layout & Alignment Parity` | `Measured` | Hary Irfantri | `2027-01-29` | `Open` | Four misaligned right edges in `308 px` left sidebar; `Single \| Scroll \| Grid` shifts `27 px`; `PreviewZoomBar` uses `12 px` vs `16 px` padding |
| `PW-INSP-20261207-O03` | [`DocumentEditor.tsx`](../../src/components/DocumentEditor.tsx), [`PresentationEditor.tsx`](../../src/components/PresentationEditor.tsx), [`DocumentCoverPanel.tsx`](../../src/components/DocumentCoverPanel.tsx), [`WorkbenchPreflightPanel.tsx:77`](../../src/components/WorkbenchPreflightPanel.tsx#L77), [`DocumentOutlineRail.tsx`](../../src/components/DocumentOutlineRail.tsx), [`PresentationOutlineRail.tsx`](../../src/components/PresentationOutlineRail.tsx) | `Layout & Alignment Parity` | `Measured` | Hary Irfantri | `2027-01-06` | `Accepted Risk` | Seven editor parity gaps (skip link, canvas rhythm/`Editor options`, 3 label typography variants, mixed border/radius/fill, `560 px` vs `620 px` drawer `maxWidth`, `Fix` button style, outline drag/menu style) |
| `PW-INSP-20261207-O04` | [`WorkspaceLaunchpadHeader.tsx`](../../src/components/WorkspaceLaunchpadHeader.tsx), [`WorkspaceLaunchpadArt.tsx:152-161`](../../src/components/WorkspaceLaunchpadArt.tsx#L152-L161), [`WorkspaceHome.tsx`](../../src/components/WorkspaceHome.tsx), [`WorkspaceAssetsView.tsx`](../../src/components/WorkspaceAssetsView.tsx), [`WorkspaceLibraryToolbar.tsx`](../../src/components/WorkspaceLibraryToolbar.tsx), [`WorkspaceLibraryTable.tsx`](../../src/components/WorkspaceLibraryTable.tsx), [`WorkspacePreviewRail.tsx`](../../src/components/WorkspacePreviewRail.tsx), dialogs | `Layout & Alignment Parity` | `Measured` | Hary Irfantri | `2027-01-06` | `Accepted Risk` | Six Workspace Home & dialog parity gaps (`40 px` vs `44 px` scrolled topbar; `-right-6` `16:9` art clip at `1440 px`; `Folios` vs `Figures` tab/toolbar/CTA/hover drift; `176 px` vs `160 px` filter select width + `8 px` table edge drift; `WorkspacePreviewRail` `44 px` header/`12 px` vs `16 px` padding/miniature HTML deck/toggle; dialog padding/widths) |
| `PW-INSP-20261207-O05` | [`WorkbenchSidebar.tsx`](../../src/components/WorkbenchSidebar.tsx), [`WorkbenchRightSidebar.tsx:172`](../../src/components/WorkbenchRightSidebar.tsx#L172), [`WorkspaceLibraryToolbar.tsx:74-79`](../../src/components/WorkspaceLibraryToolbar.tsx#L74-L79), [`WorkspaceNewMenu.tsx:31-98`](../../src/components/WorkspaceNewMenu.tsx#L31-L98), [`DocumentStructuredPanels.tsx`](../../src/components/DocumentStructuredPanels.tsx), [`PresentationEditor.tsx`](../../src/components/PresentationEditor.tsx) | `Layout & Alignment Parity` | `Judgment` *(Informative)* | Hary Irfantri | `2027-01-06` | `Accepted Risk` | Eight live UX polish items (floating `group-focus-visible` rail tooltips, collapsed brand button duplicating Search, stacked `100 px` mobile headers, `796 px` mobile home pre-content chrome, wrap `· 1 selected`, empty sub-row below `Figures 0`, `Create folio` icon centering, duplicate headings & missing Deck metadata close button) |
| `PW-INSP-20261207-O06` | [`A4PreviewPane.tsx:361`](../../src/components/A4PreviewPane.tsx#L361), [`PresentationEditor.tsx:727,730,940`](../../src/components/PresentationEditor.tsx#L940), [`DocumentEditor.tsx:878`](../../src/components/DocumentEditor.tsx#L878), [`WorkbenchSidebar.tsx:812,909,918,1156`](../../src/components/WorkbenchSidebar.tsx#L909), [`AssetPickerPopover.tsx:370,374`](../../src/components/AssetPickerPopover.tsx#L370), [`WorkspaceLibraryTable.tsx:101-123`](../../src/components/WorkspaceLibraryTable.tsx#L101-L123), [`AssetInspectDialog.tsx:324-383`](../../src/components/AssetInspectDialog.tsx#L324-L383), [`CommandPaletteDialog.tsx:389`](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/CommandPaletteDialog.tsx#L389) | `Typography & Monospace Boundary` | `Measured` | Hary Irfantri | `2027-01-06` | `Closed` | `font-code` misused on non-code UI counters, dates, eyebrows, and badges (`DESIGN.md §2`); off-scale `text-[10px..16px]` classes and mixed sibling button font tiers |
| `PW-INSP-20261207-O07` | [`CommandPaletteDialog.tsx`](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/CommandPaletteDialog.tsx), [`WorkbenchSidebar.tsx`](../../src/components/WorkbenchSidebar.tsx), [`GLOSSARY.md`](../../GLOSSARY.md), [`DocumentSectionChecks.tsx`](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/DocumentSectionChecks.tsx), [`src/utils/responsiveControl.ts:163,176`](../../src/utils/responsiveControl.ts#L163) | `Dead Code & Drift` | `Measured` | Hary Irfantri | `2027-01-06` | `Closed` | Two exported components never imported in `src/` (`CommandPaletteDialog.tsx` Protected Working Area, `DocumentSectionChecks.tsx`); `GLOSSARY.md §4` defines `Command Palette` as a modal while live `⌘K`/`Ctrl K` opens an inline sidebar search list (decision needed: wire modal vs. amend `GLOSSARY.md §4` + ADR + remove `CommandPaletteDialog.tsx`); `responsiveControl.ts` doc comments cite stale `48px` dock |
| `PW-INSP-20261207-O08` | [`src/components/ConfirmDialog.tsx:37`](../../src/components/ConfirmDialog.tsx#L37) | `Layout & Alignment Parity` | `Measured` | Hary Irfantri | `2027-01-06` | `Closed` | `w-full max-w-md` leaves `0 px` horizontal viewport margin on `< 448 px` (`390×844` confirmed); `w-10 h-10` (`40 px`) icon box (`Finalized UI Area`, `R6.3`) |
| `PW-INSP-20261207-O09` | [`src/components/StatusBadge.tsx:36-38`](../../src/components/StatusBadge.tsx#L36-L38) | `Control Sizing & Touch Targets` | `Measured` | Hary Irfantri | `2027-01-06` | `Accepted Risk` | Finalized primitive uses `gap-1.5`, `py-0.5`, `w-1.5 h-1.5` minor half-step spacing (`Finalized UI Area`, tracked for Owner alignment decision) |
| `PW-INSP-20261207-O10` | [`WorkspaceHome.tsx:708-726`](../../src/components/WorkspaceHome.tsx#L708-L726), [`WorkspaceAssetsView.tsx`](../../src/components/WorkspaceAssetsView.tsx) | `Layout & Alignment Parity` | `Measured` | Hary Irfantri | `2027-01-06` | `Closed` | With a short folio list, the `min-h-[320px]` workspace card ends mid-page inside the full-height `#root` shell, leaving ~`200 px` of empty canvas below at `1440×900` (`8619b54` re-verification) |
| `PW-INSP-20261207-O11` | `public/` (missing `robots.txt`) | `Performance & Build` | `Measured` | Hary Irfantri | `2027-01-06` | `Closed` | No `robots.txt` ships under `public/`, so `/robots.txt` falls through to SPA HTML; Lighthouse flags invalid `robots.txt` and SEO `80` (discoverability observation, no normative clause breached; `8619b54` re-verification) |
| `PW-INSP-20261207-O12` | [`scripts/baselines/theme-contrast.json`](../../scripts/baselines/theme-contrast.json) | `Dead Code & Drift` | `Measured` | Hary Irfantri | `2027-01-06` | `Closed` | `check:static` reports `T3/theme-contrast: failing pairs shrank from 2 to 1` after PR `#137` fixed `F09`; tighten baseline `2 -> 1` (`R2` path), while pre-existing `irvantri:--lp-quiet-bar/--lp-bg-bar` remains open (`8619b54` re-verification) |

<details>
<summary>Preserved detailed breakdown for §5.2 Advisory Observations (O01–O07, O10–O12)</summary>

* **`O01` (`scrollbar-gutter: stable`):** Reserves `~10 px` on `#pages-rail` (A4 preview `20 px` left vs `30 px` right margin; Preflight/Export buttons end `x = 1358 px` vs header/footer `x = 1368 px`), `PresentationEditor` `#writing-surface` (`581.6 px` vs `592 px` in `DocumentEditor`), and `WorkspacePreviewRail` body; `DocumentAssetsPanel.tsx:865` overrides to `auto`, jumping horizontally when scrolling appears.
* **`O02` (Sidebar & preview alignment):** In `308 px` left sidebar at `1440×900`, `#brand-pin` ends at `295.2 px` (`-mr-space-1`), Omnisearch / `+ Add section` end at `291.2 px`, active outline rows end at `288.8 px`, while left edges vary (`56 px` vs `64 px`); switching `Single` (`x = 1144–1280`) to `Scroll`/`Grid` (`x = 1117–1253`) shifts the switcher `27 px`; `PreviewZoomBar.tsx:36` uses `px-space-3` under `px-space-4`.
* **`O03` (`DocumentEditor` vs `PresentationEditor`):** Skip link present (`DocumentEditor.tsx:742-747`) vs absent (`PresentationEditor.tsx:547`); `Editor options` (`30×30`) & `leading-[28px]` vs no `Editor options` & `leading-[1.28]` (`PresentationEditor.tsx:647,747`); 3 label styles (`text-label-lg` in `DocumentCoverPanel.tsx:55`, `text-label-sm` / `text-[12px] font-medium` in `PresentationEditor.tsx:655,755`); Slide inputs mix `rounded-sm`/`rounded-md`, `border-border-default`/`border-border-subtle`, `dark:bg-dark-surface`/`bg-light-canvas` (`PresentationEditor.tsx:793,815,836`); drawer `maxWidth` `560 px` (`DocumentEditor.tsx:984`) vs `620 px` (`PresentationEditor.tsx:850`); Preflight vs Export `Fix` button (`md:min-h-[28px]` vs `md:min-h-[30px]`); outline drag (`border-t-2` vs `ring-2`) and divider spacing (`my-space-1` vs `my-0.5`).
* **`O04` (Workspace Home & dialogs):** Collapsed `Topbar` mixes `40 px` search and `44 px` buttons (`WorkspaceLaunchpadHeader.tsx:423-432`); decorative `16:9` art (`-right-6`) clips at `1440 px` (`WorkspaceLaunchpadArt.tsx:152-161`); `Figures` uses `14 px` icon, duplicate `Upload figures` CTA on empty state, mixed `34 px`/`36 px` toolbar heights, non-sticky table without `table-fixed`, visible `Actions` header, missing Dark hover colors on list actions (`L1116-L1164` vs `L918-L967`); `Folios` `All formats` (`176 px`) wider than `Recently updated` (`160 px`) and `⋮` extends `8 px` past toolbar (`x = 1401` vs `1393`); `WorkspacePreviewRail` `44 px` header/`px-space-3` body vs `p-space-4` footer, unshared icon on `Duplicate` vs `Export as JSON`, miniature HTML deck vs `<SlideSheetFrame>`, `#btn-toggle-workspace-preview` visible on empty state; dialogs mix `ConfirmDialog` (`p-space-6 max-w-md`), `AssetInspectDialog` (`px-space-5 max-w-2xl`), and `CommandPaletteDialog` (`w-[calc(100%-2rem)]`).
* **`O05` (UX friction):** `group-focus-visible:opacity-100` lingers after click (`WorkbenchSidebar.tsx:428`, `WorkbenchRightSidebar.tsx:172`); collapsed brand button duplicates Search (`WorkbenchSidebar.tsx:549-555`); `100 px` stacked mobile headers (`390×844`); `796 px` pre-content chrome on mobile Workspace Home; orphan `· 1 selected` wrap (`WorkspaceLibraryToolbar.tsx:74-79`); Figures toggle on empty sub-row; `WorkspaceNewMenu.tsx:31-98` icon centering; duplicate card headers & missing Deck metadata close button.
* **`O07` (`Command Palette` modal vs. inline divergence):** `GLOSSARY.md §4` specifies `Command Palette` as a modal, whereas live `⌘K`/`Ctrl K` activates an inline sidebar search list in `WorkbenchSidebar.tsx` without a scrim while `CommandPaletteDialog.tsx` (`Protected Working Area`) sits unimported; resolve via Owner decision before removing `CommandPaletteDialog.tsx` or replacing the inline list.
* **`O10` (Short-list Workspace shell height):** Seeded with two folios at `1440×900`, the `min-h-[320px]` library card inside the `h-screen` shell ends mid-viewport, leaving ~`200 px` of empty canvas beneath the card.
* **`O11` (Missing `robots.txt`):** `GET /robots.txt` returns `text/html` from the SPA fallback because no `robots.txt` exists under `public/`, causing Lighthouse SEO to report `80` and fail `robots-txt`.
* **`O12` (`T3` baseline shrink after `#137`):** `scripts/baselines/theme-contrast.json` still lists `total: 2` (`dark:--lp-outline-hero/--lp-bg-hero` plus `irvantri:--lp-quiet-bar/--lp-bg-bar`); only the `F09` Dark outline failure was resolved by `#137`, so tightening the ratchet to `1` (not `0`) aligns the baseline while leaving the pre-existing `Irvantri` sticky-bar quiet ink issue tracked.

</details>

## 6. Protected & Finalized Areas

Per [`DESIGN.md §5`](../../DESIGN.md#L41-L46) and [`ARCHITECTURE.md §5`](../../ARCHITECTURE.md#L64-L84), these files require written Repository Owner **Protected-Area Authorization** (`G03 §5.7.4`, distinct from `H02 §4` *Owner Authorization*) before remediation edits:

| Finding ID | Item | Authorization required | Protected-Area Authorization reference | Status |
| :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F02`, `F12`, `F13`, `O04` | [`src/components/WorkspaceLaunchpadHeader.tsx`](../../src/components/WorkspaceLaunchpadHeader.tsx) (`Protected Working Area`) | `Yes` | `Granted 2026-12-07 17:55 UTC on #136, limited to this file and WorkspaceLibraryTable.tsx (R6.1 / PR #146); F02 re-verification was read-only` | `F02 Closed; other findings Open (authorization limited to F02)` |
| `PW-INSP-20261207-F15` | [`src/components/WorkspaceLaunchpadHeader.tsx`](../../src/components/WorkspaceLaunchpadHeader.tsx) (`Protected Working Area`) | `Yes` | [Granted 2026-12-26 for the import tooltip only](https://github.com/Irvantri-Standards/standards-pageworks/issues/419#issuecomment-8101187162) | `Closed` |
| `PW-INSP-20261207-F02`, `F13`, `O04`, `O06` | [`src/components/WorkspaceLibraryTable.tsx`](../../src/components/WorkspaceLibraryTable.tsx) (`Protected Working Area`) | `Yes` | `Granted 2026-12-07 17:55 UTC on #136, limited to this file and WorkspaceLaunchpadHeader.tsx (R6.1 / PR #146); F02 re-verification was read-only` | `F02 Closed; other findings Open (authorization limited to F02)` |
| `PW-INSP-20261207-F11`, `F12`, `F14`, `O03` | [`src/components/PresentationOutlineRail.tsx`](../../src/components/PresentationOutlineRail.tsx) (`Protected Working Area`) | `Yes` | `pending` | `Open` |
| `PW-INSP-20261207-F12`, `F14` | [`src/components/CustomSelect.tsx`](../../src/components/CustomSelect.tsx#L164-L218) (`Finalized UI Area`) | `Yes` | `pending` | `Open` |
| `PW-INSP-20261207-O08` | [`src/components/ConfirmDialog.tsx`](../../src/components/ConfirmDialog.tsx#L37) (`Finalized UI Area`) | `Yes` | [Granted 2026-12-26 for the side margin only](https://github.com/Irvantri-Standards/standards-pageworks/issues/425#issuecomment-8102805743) | `Closed` |
| `PW-INSP-20261207-O09` | [`src/components/StatusBadge.tsx`](../../src/components/StatusBadge.tsx#L36-L38) (`Finalized UI Area`) | `Yes` | `Not needed: no change planned` | `Accepted Risk` |
| `PW-INSP-20261207-O06` | [`src/components/CustomSelect.tsx`](../../src/components/CustomSelect.tsx) (`Finalized UI Area`) | `Yes` | [Granted 2026-12-26 for the badge font only](https://github.com/Irvantri-Standards/standards-pageworks/issues/427#issuecomment-8102806563) | `Closed` |
| `PW-INSP-20261207-O07` | [`CommandPaletteDialog.tsx`](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/CommandPaletteDialog.tsx) (`Protected Working Area`) | `Yes` | [Granted 2026-12-26 for deletion](https://github.com/Irvantri-Standards/standards-pageworks/issues/428#issuecomment-8102806976) | `Closed` |
| `PW-INSP-20261207-O04` | [`src/components/WorkspaceLaunchpadArt.tsx`](../../src/components/WorkspaceLaunchpadArt.tsx) (`Protected Working Area`) | `Yes` | `pending` | `Open` |

> No finding in a protected working area or finalized subject area may be remediated before the Repository Owner records written Protected-Area Authorization (`G03 §5.7.4`).

## 7. Remediation Plan

Execute changes as seventeen strict one-concern `PR`s (`G01 (v2.0.0) §5.5`), verifying each PR with `npm run check` (`tsc --noEmit`, unit tests, build, `check:static -- --check-dist`) and mandatory `H01 (v2.0.0) §5.8.1` manual keyboard and screen-reader spot checks on UI changes:

| PR / Task | Closes findings | Risk Class | Protected-Area Authorization | Manual verification | Acceptance criteria |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `R1.1` | `PW-INSP-20261207-F01` | `R1` | `No` | `H01 §5.8.1 spot check` | Zero Tailwind spacing utilities compile to `0 px`; `T1` passes |
| `R1.2` | `PW-INSP-20261207-F06` | `R1` | `No` | `H01 §5.8.1 spot check` | Active viewports preserve full bottom footer when `storageError` alert renders |
| `R1.3` | `PW-INSP-20261207-F08` | `R1` | `No` | `H01 §5.8.1 spot check` | Hovered/focused action bars do not overlap labels; inline toggle probe matches `30 px` width |
| `R1.4` | `PW-INSP-20261207-F09` | `R1` | `No` | `H01 §5.8.1 spot check` | Dark mode `Import folio` button border passes contrast pair check (`T3`) |
| `R2.1` | `PW-INSP-20261207-F03` | `R1` | `No` | `H01 §5.8.1 spot check` | Prose `+` trigger stays 100% inside `<main>` (`x ≥ 0`) at `390×844` and `320×640` |
| `R2.2` | `PW-INSP-20261207-F04` | `R1` | `No` | `H01 §5.8.1 spot check` | `Revision History` and `Distribution List` columns fit at `1440 px` and reflow to cards `< 768 px` |
| `R3.1` | `PW-INSP-20261207-F07` | `R1` | `No` | `H01 §5.8.1 spot check` | `Page 4 of 7` renders untruncated and `<` / `>` chevrons meet target criteria in `390×844` drawer |
| `R3.2` | `PW-INSP-20261207-F10` | `R1` | `No` | `H01 §5.8.1 spot check` | All 8 `PresentationEditor` fields labeled (`axe-core` clean); `AssetInspectDialog` traps Tab (`T5`); rename inputs carry solid 2 px focus ring |
| `R3.3` | `PW-INSP-20261207-F11`, `O01`, `O02`, `O03`, `O05` | `R2` | `Yes — pending (PresentationOutlineRail.tsx)` | `H01 §5.8.1 + G01 §5.3.4 Preview` | Left/right `56 px` divided rails & `48 px` persistent footer match; sticky bottom `Add slide` CTA added; preview alignment & tooltips resolved |
| `R4` | `PW-INSP-20261207-F12`, `F13`, `F14`, `O04`, `O09` | `R1` *(or `R2` if `StatusBadge` modified)* | `Yes — pending (WorkspaceLaunchpadArt.tsx; StatusBadge.tsx if modified)` | `H01 §5.8.1 spot check` | Non-exempt controls meet `30/36/44 px` tiers (`44 px` mobile floor, WCAG `2.5.8` documented); `≥ 12 px` mobile separation; `T2` grid ratchet shrinks |
| `R5` | `PW-INSP-20261207-F15`, `O06`, `O07` | `R0` / `R1` | `Yes — pending (CommandPaletteDialog.tsx if modified)` | `H01 §5.8.1 if UI text changes` | `T6` passes with zero retired UI strings; non-code UI moved out of `font-code`; resolve the `GLOSSARY.md §4` modal-vs-inline divergence by Owner decision before changing or removing `CommandPaletteDialog.tsx`; `DocumentSectionChecks.tsx` and `responsiveControl.ts` changes remain separately reviewed |
| `R6.1` | `PW-INSP-20261207-F02` | `R2` | `Granted 2026-12-07 17:55 UTC (Protected Working Area); merged 2026-12-07T18:23:24Z as 7f5c93c (PR #146)` | `H01 §5.8.1 + G01 §5.3.4 Preview` | Zero horizontal overflow or clipped primary controls at `320×640` (`T4`); re-measured at `c6f498b` with `0 px` hero protrusion, readable full placeholder, wrapped `Clear`, and contained Actions button; closed after [independent confirmation](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860) and [#166](https://github.com/Irvantri-Standards/standards-pageworks/pull/166) T4 convergence |
| `R6.2` | `PW-INSP-20261207-F05` | `R1` | `No (no finalized file changed; #412)` | `H01 §5.8.1 + G01 §5.3.4 Preview` | `All statuses` dropdown renders all 7 `C02` options including `Deprecated` without vertical clipping |
| `R6.3` | `PW-INSP-20261207-O08` | `R2` | `Yes — pending (Finalized UI Area)` | `H01 §5.8.1 + G01 §5.3.4 Preview` | `ConfirmDialog` maintains `16 px` horizontal viewport margin at `390×844` and `320×640` |
| `R7.1` | `PW-INSP-20261207-O12` | `R2` | `No` | `H01 §5.8.1 spot check` | Tighten `theme-contrast.json` from `2` to `1` after `F09` closure; retain the open Irvantri quiet-bar pair as the sole grandfathered failure |
| `R7.2` | `PW-INSP-20261207-O11` | `R1` | `No` | `H01 §5.8.1 spot check` | Ship a `robots.txt` response instead of SPA HTML at `/robots.txt`; Lighthouse no longer reports `robots-txt` invalid |
| `R7.3` | `PW-INSP-20261207-O10` | `R1` | `No` | `H01 §5.8.1 + G01 §5.3.4 Preview` | At `1440×900` with a short folio list, the gap between the library card and the available shell bottom is no more than `32 px` |

> One concern per pull request (`G01 §5.5`). Acceptance criteria are observable outcomes, not intentions (`G03 §5.9.2`).

## 8. Automation Gaps

| Finding ID | Machine-detectable | Proposed check ID | Target workflow | Pass/fail criterion | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F01` | `Yes` | `T1` (`token-aware-spacing`) | `verify` (`scripts/check-static.mjs`) | Fails on any `*-space-*` utility in `src/` missing a matching `--spacing-space-*` token in `src/index.css` (zero baseline) | `Active (#130)` |
| `PW-INSP-20261207-F14` | `Yes (pre-existing baseline)` | `T2` (`grid-4px-ratchet`) | `verify` (`scripts/baselines/grid-spacing.json`) | Fails if off-`4 px` grid count exceeds `scripts/baselines/grid-spacing.json` (`272`, shrinking ratchet only) | `Active (#130)` |
| `PW-INSP-20261207-F09`, `O12` | `Yes` | `T3` (`theme-contrast-pairs`) | `verify` (`scripts/check-static.mjs`) | Fails if declared Light / Irvantri / Dark token pairs breach `B02` minimum contrast ratios (`scripts/baselines/theme-contrast.json`, `0` grandfathered entries, shrinking ratchet) | `Active (#130)` |
| `PW-INSP-20261207-F02`, `F03`, `F05`, `F07` | `Yes (viewport & control sweep)` | `T4` (`compact-320-reflow`) | `e2e` (`scripts/e2e/verify-pageworks.mjs`) | Fails on `320×640` overflow or clipped primary control outside WCAG 2.2 `1.4.10` two-dimensional sheet/scroll exceptions | `Active (#130; enhanced #166/#165)`; F02: populated fixture, hero/search alignment, native sticky text/ancestor/Tab/hit-test, selection containment and Actions dimensions/containment/hit-test at 320/359/360/479/480 px; all 20 groups passed [main E2E](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581257/job/147896120344) and [live smoke](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) at f93bdfe, four independent negative controls detected. F03/F05/F07 retained the T4 linkage at that point. F05 and F07: `Active` in `scripts/e2e/verify-clipping.mjs` since [#418](https://github.com/Irvantri-Standards/standards-pageworks/pull/418). |
| `PW-INSP-20261207-F10` | `Yes (dialog trap + axe)` | `T5` (`dialog-focus-trap`) | `e2e` (`scripts/e2e/verify-pageworks.mjs`) | Fails if focus escapes open `AssetInspectDialog` onto page DOM or `Escape` does not return focus to trigger (zero baseline) | `Active (#130)` |
| `PW-INSP-20261207-F15` | `Yes` | `T6` (`retired-nomenclature-ext`) | `verify` (`scripts/check-static.mjs`) | Fails if `§4B` retired UI strings in non-test `src/` exceed `scripts/baselines/retired-nomenclature.json` (`2`, shrinking ratchet; both are `Back` buttons) | `Active (#130)`; baseline lowered from 18 in #418. It does not cover the import tooltip |
| `PW-INSP-20261207-O11` | `Yes` | `T7` (`robots-txt-response`) | `e2e` (`scripts/e2e/verify-pageworks.mjs`) | Fails if `GET /robots.txt` returns SPA HTML or an invalid/missing robots policy instead of the expected text response | `Not built`: Cloudflare serves the file, so a pull request check cannot see it |
| `PW-INSP-20261207-O10` | `Yes` | `T8` (`workspace-short-list-shell`) | `e2e` (`scripts/e2e/verify-pageworks.mjs`) | With a short seeded folio list at `1440×900`, fails if the gap between the library card and available shell bottom exceeds `32 px` | `Active` in `scripts/e2e/verify-clipping.mjs` ([#439](https://github.com/Irvantri-Standards/standards-pageworks/pull/439)) |
| `PW-INSP-20261207-F04`, `F06`, `F08`, `F11`, `F12`, `F13`, `O01`–`O09` | `No — subjective visual layout, hover probe logic, or qualitative UX polish` | `—` | `—` | Verified through one-concern PR review and `H01 §5.8.1` manual spot checks | `—` |

> Under the Repository-Backed Profile, the target workflow SHALL be a `PR`-blocking workflow and never a scheduled job (`G03 §5.10.3`, `H01 §5.6.1`). Where pre-existing violations exist, new checks ship with a shrinking baseline or ratchet (`G03 §5.10.5`).

## 9. Closure Log

| Finding ID | Status | Closed on | Closure evidence | Confirmed by |
| :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F01` | `Closed` | `2026-12-07` | `Zero unresolved *-space-* utilities in src/ (PR #123; T1 zero-baseline gate active via #130)` | `Hary Irfantri (PR #123 merge approval)` |
| `PW-INSP-20261207-F02` | `Closed` | `2026-12-09` (WITA) | D02/D03 reflow: 0 px hero protrusion; 83.64 px placeholder in 110 px CSS content, actual Tab/pointer access; Clear contained in 286 px strip; 44×44 px Actions in 44 px content box at 320 px, all boundary sweeps pass. [Merged T4 #166](https://github.com/Irvantri-Standards/standards-pageworks/pull/166) and [live smoke](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) at f93bdfe: 20/20 groups. | [Gemini (Task: Linux sandbox + GitHub MCP), independent Inspection Reviewer](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860); automation [independent review](https://github.com/Irvantri-Standards/standards-pageworks/pull/166#issuecomment-7534235304) and Owner-authorized merge #166 |
| `PW-INSP-20261207-F03` | `Closed` | `2026-12-16` | `D02 (v2.1.0) §5.1.2`: the trigger lies inside the viewport and its clipping ancestors and opens the menu at 320, 390, 639 and 640 px ([Pilot 1 report](2026-12-16-pilot1-targeted-inspection-report.md), `PAGEWORKS-PILOT1-RERUN-10` on `9152a50`). Its size, 24×24 px (`B04 (v1.3.0) §5.1.4`), stays open under F12; [#269](https://github.com/Irvantri-Standards/standards-pageworks/pull/269). Recorded here on 2026-12-26 | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/421#issuecomment-8101393108) |
| `PW-INSP-20261207-F04` | `Closed` | `2026-12-26` | `D03 §5.3.3` and `B04 §5.1.3`: no horizontal scrolling in either panel at 1440, 768, 390 and 320 px, rows are cards below 768 px, and the add buttons sit 16 px below the rows (live at `09d2b4ed10ff5e7c4f71bbca1890d9594dee9805`); [#411](https://github.com/Irvantri-Standards/standards-pageworks/pull/411) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/415#issuecomment-8099874551) |
| `PW-INSP-20261207-F05` | `Closed` | `2026-12-26` | `D03 §5.2.6`: with one folio, all 7 options are fully visible by hit test at 1440 px in Light, Irvantri and Dark and at 1280 px in Light (live at `09d2b4ed10ff5e7c4f71bbca1890d9594dee9805`); [#412](https://github.com/Irvantri-Standards/standards-pageworks/pull/412). Automated check: [#418](https://github.com/Irvantri-Standards/standards-pageworks/pull/418) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/415#issuecomment-8099874551) |
| `PW-INSP-20261207-F06` | `Closed` | `2026-12-07` | `D02 §5.4.1 satisfied: all three active view shells use `flex-1 min-h-0` (`H_SCREEN_HITS=0`); verified by PR #138 with `npm run check` and Playwright E2E | `Hary Irfantri (PR #138 merge approval)` |
| `PW-INSP-20261207-F07` | `Closed` | `2026-12-26` | `B04 §5.1.4` and `D03 §5.1.2`: labels are complete and the arrows are 44×44 px at 390 and 320 px, in both editors (live at `09d2b4ed10ff5e7c4f71bbca1890d9594dee9805`); [#413](https://github.com/Irvantri-Standards/standards-pageworks/pull/413). Automated check: [#418](https://github.com/Irvantri-Standards/standards-pageworks/pull/418) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/415#issuecomment-8099874551) |
| `PW-INSP-20261207-F08` | `Closed` | `2026-12-07` | `DESIGN.md §4 probe/clearance parity satisfied: rendered probe width and flex-flow action bar match; Folios row reserves sufficient action clearance; verified by PR #139 with `npm run check`, T2 `272/272`, and Playwright E2E | `Hary Irfantri (PR #139 merge approval)` |
| `PW-INSP-20261207-F09` | `Closed` | `2026-12-07` | `B02 §5.7` non-text contrast criterion (≥`3.0:1`) satisfied for the Dark hero outline; `T3` failing pairs reduced `2→1`, verified by PR #137 and `8619b54` re-verification | `Hary Irfantri (PR #137 merge approval)` |
| `PW-INSP-20261207-F10` | `Closed` | `2026-12-07` | `All 8 deck labels associated, AssetInspectDialog native <dialog>.showModal() focus trap (T5 active via #130), and solid 2px FOCUS_RING on inline rename inputs (PR #125)` | `Hary Irfantri (PR #125 merge approval)` |
| `PW-INSP-20261207-F11` | `Open` | `—` | `—` | `—` |
| `PW-INSP-20261207-F12` | `Open` | `—` | `—` | `—` |
| `PW-INSP-20261207-F13` | `Open` | `—` | `—` | `—` |
| `PW-INSP-20261207-F14` | `Open` | `—` | `—` | `—` |
| `PW-INSP-20261207-F15` | `Closed` | `2026-12-26` | `C02 §5.5`, `C03 §5.1.2` and `GLOSSARY.md`: none of the ten texts remains in the source or was found in both editors and search, and the shortcut follows the system (live at `83112c0a862c3b7848f2acbc97f28c4d415615c4`; Mac simulated); [#414](https://github.com/Irvantri-Standards/standards-pageworks/pull/414), [#420](https://github.com/Irvantri-Standards/standards-pageworks/pull/420) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/421#issuecomment-8101393108) |
| `PW-INSP-20261207-O01` | `Accepted Risk` | `2026-12-26` | `D03 (v2.2.1) §5.7.1` recommends `scrollbar-gutter: stable`. The 10 px remain (sheet margins 20 and 30 px) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |
| `PW-INSP-20261207-O02` | `Open` | `—` | `—` | `—` |
| `PW-INSP-20261207-O03` | `Accepted Risk` | `2026-12-26` | The skip link ([#268](https://github.com/Irvantri-Standards/standards-pageworks/pull/268)) and the field borders ([#291](https://github.com/Irvantri-Standards/standards-pageworks/pull/291)) are fixed. Small style differences between the two editors remain | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |
| `PW-INSP-20261207-O04` | `Accepted Risk` | `2026-12-26` | Remaining: filter widths of 176 and 160 px, row menus 8 px past the toolbar, clipped artwork at 1440 px and mixed padding. Control sizes stay under F12 | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |
| `PW-INSP-20261207-O05` | `Accepted Risk` | `2026-12-26` | Tooltips no longer stay after a mouse click. The other items are judgment only and remain | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |
| `PW-INSP-20261207-O06` | `Closed` | `2026-12-26` | `DESIGN.md` §2: in the views checked in both editors, only codes, versions, rule IDs and the shortcut use the code font (live at `48e492299c84cb50220aa549df1a08fe4531f126`); [#434](https://github.com/Irvantri-Standards/standards-pageworks/pull/434). The count badge in dropdown lists was not measured live. The remaining off-scale text sizes are an [accepted risk](https://github.com/Irvantri-Standards/standards-pageworks/issues/427#issuecomment-8102806563) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8104408076) |
| `PW-INSP-20261207-O07` | `Closed` | `2026-12-27` | `GLOSSARY.md` §4 and [ADR 0060](../adr/0060-command-palette-in-the-sidebar.md): the shortcut opens the search inside the sidebar in both editors, without a pop-up (live at `310e060b991e2d5a23dfe6e5b61b15ad16c3131e`); both unused components are deleted; [#440](https://github.com/Irvantri-Standards/standards-pageworks/pull/440) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8114160699) |
| `PW-INSP-20261207-O08` | `Closed` | `2026-12-26` | Plan `R6.3`: 16 px margin on both sides at 390 and 320 px (live at `48e492299c84cb50220aa549df1a08fe4531f126`); [#432](https://github.com/Irvantri-Standards/standards-pageworks/pull/432) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8104408076) |
| `PW-INSP-20261207-O09` | `Accepted Risk` | `2026-12-26` | The 2 px half-steps of the finalized badge remain | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |
| `PW-INSP-20261207-O10` | `Closed` | `2026-12-26` | Plan `R7.3`: at most 32 px empty below the card with two folios at 1440×900 (live at `593f21c246148697824c800e92f73fa8b227ee04`); [#433](https://github.com/Irvantri-Standards/standards-pageworks/pull/433). Automated check `T8`: [#439](https://github.com/Irvantri-Standards/standards-pageworks/pull/439) | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8104866279) |
| `PW-INSP-20261207-O11` | `Closed` | `2026-12-26` | `GET /robots.txt` returns `text/plain`, and Lighthouse 12.8.2 reports it as valid with an SEO score of 100 (live at `5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a`). Automation is infeasible in a pull request check: Cloudflare serves the file, not the build | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |
| `PW-INSP-20261207-O12` | `Closed` | `2026-12-26` | `B02 (v2.3.0) §5.7`: the baseline is 0 and all 87 pairs pass (`check:static` at `5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a`; [#289](https://github.com/Irvantri-Standards/standards-pageworks/pull/289), [#293](https://github.com/Irvantri-Standards/standards-pageworks/pull/293)). Check `T3` is active | [Hary Irfantri](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373) |

> Closure evidence states the satisfied criterion and its measurement. A visual capture alone evidences a state, not a criterion (`G03 §5.6.4`).

> Historical measurements remain tied to 4bc3100 and 8619b54; F02 re-verification at c6f498b, [independent reviewer confirmation](https://github.com/Irvantri-Standards/standards-pageworks/pull/164#issuecomment-7531551860) and [merged T4 automation](https://github.com/Irvantri-Standards/standards-pageworks/pull/166) with [live smoke](https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48184581282/job/147896120404) at f93bdfe establish closure under G03 §§5.7.5, 5.10.3–5.10.5 and 5.11.1. That update left six findings Closed and 21 Open.

> Update of 2026-12-26: F04, F05, F07 and F15 are Closed. F03 was closed on 2026-12-16 in the Pilot 1 report and is now recorded here. This leaves 11 Closed and 16 Open. The automated check for F05 and F07 merged in [#418](https://github.com/Irvantri-Standards/standards-pageworks/pull/418) and fails on the build before the fixes (`5371ee5`). Measured in Chromium on the live site by Claude (Code / Web), which also wrote the fixes; the Repository Owner confirmed the evidence. Other browsers and screen readers were not tested. No other finding is closed by this update.

> Second update of 2026-12-26: the Repository Owner [approved the decisions on O01 to O12](https://github.com/Irvantri-Standards/standards-pageworks/issues/429#issuecomment-8102807373). O11 and O12 are Closed. O01, O03, O04, O05 and O09 are Accepted Risk. O02 stays Open and moves to 2027-01-29, together with [F12](https://github.com/Irvantri-Standards/standards-pageworks/issues/430). O06, O07, O08 and O10 stay Open until their fixes are live and confirmed. For O06, the remaining off-scale text sizes are an accepted risk and only the font is fixed. This leaves 13 Closed, 5 Accepted Risk and 9 Open. Checked in Chromium on the live site and in the source at `5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a` by Claude (Code / Web). Not rechecked: some details of O03, O04 and O05, such as hover colors in Dark and icon centering.

> Third update of 2026-12-26: O06 and O08 are fixed, live and Closed, [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8104408076). O10 is also Closed, [confirmed separately](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8104866279), with its automated check `T8`. O07 stays Open. This leaves 16 Closed, 5 Accepted Risk and 6 Open. Measured in Chromium by Claude (Code / Web), which also wrote the fixes. Other browsers and screen readers were not tested.

> Update of 2026-12-27: O07 is Closed, [confirmed by the Repository Owner](https://github.com/Irvantri-Standards/standards-pageworks/issues/438#issuecomment-8114160699). This leaves 17 Closed, 5 Accepted Risk and 5 Open: F11 to F14 under the waiver REC-A04-117, and O02, due 2027-01-29.

## 10. Review Date

**Next review:** `2027-12-07` — annual scheduled cadence; event-driven F02 closure review completed `2026-12-09` WITA. The remaining Required findings (F11–F14) are covered by the waiver REC-A04-117 until `2027-03-26`. No cadence reset or new baseline inspection claimed.
