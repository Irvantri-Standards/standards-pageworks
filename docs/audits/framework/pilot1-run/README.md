# Pilot 1 run records

Execution of run `PAGEWORKS-PILOT1-200` (frozen at scope digest `8cef6dd0…`, authorized by the Owner on 2026-12-12) on approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` with Node 22.24.0 and tsx 4.23.15. Evidence goes to the Owner's private Drive folder; these files are the synthetic, public-sanitized results.

## Batch 01: X02 export rows (17)

[batch-01-x02-export-results.json](batch-01-x02-export-results.json) was computed by [evaluate_x02_export.py](evaluate_x02_export.py) from the probe output [batch-01-x02-export-probe-output.json](batch-01-x02-export-probe-output.json) (`probe-export.cjs`, Chromium 156.0.8078.79). Outcomes: 17 Pass, 0 Fail (six Press status rows, three Digital and three Press range rows, section scope, and Press Preview scope, trim, bleed and crop).

Two judgments are stated in the results: the Press Preview draws no separate bleed outline, so the 3 mm bleed row passes on crop-mark geometry (marks end 3 mm outside the trim edge) and the preview label. A reviewer who wants a drawn bleed zone should read that row as Judgment.

These outcomes are not yet entered as attempts in the frozen Ledger; that step needs evidence receipts and is done after the batches. Dispositions in the frozen Ledger remain Pending.

## Batch 02: PDF rows (21)

[batch-02-pdf-results.json](batch-02-pdf-results.json) was computed by [evaluate_pdf.py](evaluate_pdf.py) from [batch-02-pdf-probe-output.json](batch-02-pdf-probe-output.json) (`probe-pdf.cjs`) and [batch-02-crop-output.json](batch-02-crop-output.json) (`measure-crop.py`), on Node 22.24.0 and Chromium 156.0.8078.79 against the approved subject. Outcomes: 21 Pass, 0 Fail after the Owner-delegated tolerance decision in [OWNER-DECISIONS.md](OWNER-DECISIONS.md) (first version: 20 Pass, 1 Undetermined).

- `X04-press-box/media` is Pass under the press tolerance of ±0.5 mm set in OWNER-DECISIONS.md. The finished MediaBox is 230.04 × 317.16 mm on every page (+0.04 and +0.16 mm); the row itself states no tolerance.
- `X04-press-box/crop` passes on a judgment: all eight mark lines sit within 0.25 mm of the 10 mm trim lines (line width 0.2 mm, pixel 0.1 mm), and the row states no tolerance.
- `X04-finish/*-metadata` compares keywords ignoring comma separators, because pdf-lib stores them as one space-separated string.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 03: component rows (21)

[batch-03-components-results.json](batch-03-components-results.json) was computed by [evaluate_components.py](evaluate_components.py) from [batch-03-components-probe-output.json](batch-03-components-probe-output.json) (`probe-components.cjs`, keyboard activation, Chromium 156.0.8078.79, Node 22.24.0). Outcomes: 21 Pass, 0 Fail. Each row checks the accessible name and the resulting state the recipe names.

Open note for the Owner (unchanged from the input binding): rows whose state text says 390 CSS px carry a ledger context viewport of 1440×900; the probe used the width in the state text. The Deck control reads Fix in the Export panel and Jump in the Preflight panel; the recipe names it by the state it is in.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 04: R01 rows (15)

[batch-04-r01-results.json](batch-04-r01-results.json) was computed by [evaluate_r01.py](evaluate_r01.py) from [batch-04-r01-probe-output.json](batch-04-r01-probe-output.json) (`probe-labels.cjs`, Chromium 156.0.8078.79, Node 22.24.0). Outcomes: 13 Pass, 2 Fail.

- `R01-F03/gutter` Fails (finding `PW-INSP-20261207-F03`, issue [#229](https://github.com/Irvantri-Standards/standards-pageworks/issues/229)): the insert trigger's left edge is at x = -12 at 320, 390 and 639 px, outside the viewport and its clipping ancestors; it fits at 640 px. The menu opens at all four widths.
- `R01-O03/skip` Fails (finding `PW-INSP-20261207-O03`, issue [#230](https://github.com/Irvantri-Standards/standards-pageworks/issues/230)): the Document skip link is the first Tab stop but activation leaves focus on the body; the Deck has no skip link.
- The other 13 rows pass: sticky search Tab order at five widths, status-filter End key, eight Deck label associations, two dark-theme rename outlines (solid 2px), and the Cmd/Ctrl+K shortcut in both editors with no dialog mounted.

Both Fails were already filed as product issues when the inputs were bound; they are not fixed and are not closed by this record. Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 05: S07 confirm, search, focus and S03 rows (20)

[batch-05-s07-results.json](batch-05-s07-results.json) was computed by [evaluate_s07.py](evaluate_s07.py) from [batch-05-s07-probe-output.json](batch-05-s07-probe-output.json) (`probe-s07.cjs`, dark theme at 390×844 for the focus rows, Chromium 156.0.8078.79, Node 22.24.0). Outcomes: 20 Pass, 0 Fail: six delete confirmations (focus opens on Cancel; Cancel keeps everything; Delete removes only the target), six Cmd/Ctrl+K search rows, seven focus rows (each 2px solid, 1px offset, opaque) and the row-actions keyboard row.

Two judgments are stated in the results: after a search result is chosen, and after Escape, focus rests at the top of the editor (the skip link or sidebar header) and the search input stays visible. The rows allow the implemented interaction, so these are recorded as observed.

The 23 `S07-primitives` open/select/escape rows come from `pilot1-select-inputs` and are a later batch. Outcomes are not yet entered as Ledger attempts. Dispositions remain Pending.

## Batch 06: S07 select rows (24)

[batch-06-select-results.json](batch-06-select-results.json) was computed by [evaluate_select.py](evaluate_select.py) from [batch-06-select-probe-output.json](batch-06-select-probe-output.json) (`probe-select.cjs` at 1440×900 and 390×844, Chromium 156.0.8078.79, Node 22.24.0). Each row covers eight controls across both viewports (open, select, escape) and passes only when both pass. Outcomes: 23 Pass, 1 Fail.

- `S07-primitives/deck-status-select` Fails (finding `PW-INSP-20261207-S07`, issue [#248](https://github.com/Irvantri-Standards/standards-pageworks/issues/248), opened with this batch). At 390×844, with the status at Draft, open then ArrowDown then Enter closes the list without committing; the stored status stays Draft. A second ArrowDown, or a mouse click, commits. At 1440×900 the same keys commit In Review. It reproduced on three consecutive runs and with a one-second wait after opening. The other seven controls pass at both widths.
- The first run of the probe timed out on every control because it was given the wrong root. `probe-select.cjs` serves its root directly, so it needs the `dist` folder. That run is not a result.

The issue is not fixed. Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 07: X01 rule, gate, quick-fix and press-raster rows (12)

[batch-07-x01-results.json](batch-07-x01-results.json) was computed by [evaluate_x01.py](evaluate_x01.py) from [batch-07-x01-engine-output.json](batch-07-x01-engine-output.json) (`probe-engine.ts` under `node --import tsx`) and [batch-07-x01-browser-output.json](batch-07-x01-browser-output.json) (`probe-x01.cjs`, Chromium 156.0.8078.79, Node 22.24.0). Outcomes: 12 Pass, 0 Fail: three pure rules with their controls, three Export-check rows, the Document and Deck print gates, three Preflight quick fixes and the Press raster guard.

One judgment is stated in the results. `X01-rule/cover-fit-panel-panel` passes as its row describes: the metadata-panel overlap message appears only when the Owner and Approver values are 539 characters (limit 60) together with an over-tall title, so the same input also lists the two length checks and the title-box check. The overlap could not be isolated with in-limit values. If the Owner wants that row read as requiring an isolated overlap, it is not met by this input.

These are the 12 rows in the X01 input set. The other `X01` rows come from the body-rule, deck-rule, structure, cover-panel, technical and related input sets and are later batches. Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 08: X01 body-rule rows (34)

[batch-08-body-results.json](batch-08-body-results.json) was computed by [evaluate_body.py](evaluate_body.py) from [batch-08-body-probe-output.json](batch-08-body-probe-output.json) (`probe-body.mjs`: engine through `tsx` on the approved subject source, panel in Chromium 156.0.8078.79 on its build, Node 22.24.0). Seventeen rules, each as an engine row and a Preflight panel row. Outcomes: 32 Pass, 2 Fail.

- `X01-rule/signoff-engine` and `X01-rule/signoff-panel` Fail (finding `PW-INSP-20261207-X01-SIGNOFF`, issue [#255](https://github.com/Irvantri-Standards/standards-pageworks/issues/255), opened with this batch). A Sign-Off Block with no Name, or no Role, is reported and blocks export as required, but the check cites `E05 §5.8` (order of document parts). The rows pin `E05 §5.5.7`, which is the sign-off requirement. Only the clause tag is wrong.
- `X01-rule/table-empty-header-*` pass. The rows pin no standard clause (implemented rule); the subject tags the message `E05 §5.5`. This is recorded as a note.
- The other 15 rules pass in both paths: each trigger input produces the message and the pinned clause, and each paired control produces neither. The fixture's own baseline missing-Source issue was ignored, as the input recipe states.

The issue is not fixed. Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 09: X01 deck-rule rows (8)

[batch-09-deck-results.json](batch-09-deck-results.json) was computed by [evaluate_deck.py](evaluate_deck.py) from [batch-09-deck-probe-output.json](batch-09-deck-probe-output.json) (`probe-deck.mjs`: engine through `tsx`, panel in Chromium 156.0.8078.79, Node 22.24.0). Four rules (headline, line count, footer attribution, slide fit), each as an engine row and a Preflight panel row. Outcomes: 8 Pass, 0 Fail. Each trigger produced its message in both paths and no paired control did.

The rows pin no standard clause (implemented rules); the subject tags them `E04 §5.2.1`, `§5.2.3` and `§5.2.4`, recorded as notes. For slide fit, the engine row is given the overflow slide IDs as the recipe states, because the real overflow set comes from the browser render; the panel row observed the real render.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 10: X01 Distribution and Revision History rows (14)

[batch-10-structure-results.json](batch-10-structure-results.json) was computed by [evaluate_structure.py](evaluate_structure.py) from [batch-10-structure-probe-output.json](batch-10-structure-probe-output.json) (`probe-structure.mjs`: engine through `tsx`, panel in Chromium 156.0.8078.79, Node 22.24.0). Seven rules (recipient field, missing revision, revision field, revision version, top version, date, type), each as an engine row and a Preflight panel row, 14 input values in all. Outcomes: 14 Pass, 0 Fail. Every input produced its message and the pinned clause in both paths, and the unmodified control produced none. The missing-revision message is tagged `E01 §5.1.4 / E05 §5.8`, which includes the pinned `E01 5.1.4`.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 11: technical utility rows (10)

[batch-11-technical-results.json](batch-11-technical-results.json) was computed by [evaluate_technical.py](evaluate_technical.py) from [batch-11-technical-probe-output.json](batch-11-technical-probe-output.json) (`probe-technical.mjs` through `tsx` on the approved subject, Node 22.24.0; the cache name against its production build). All 10 rows Pass: exportScope full, section, pages and invalid; the two press sheet constants; word counting, markdown stripping and realised word counts (whole and split); and the service worker cache name `pageworks-5370bef-33850aca`. Unlike the capability check (Node 22.23.5), this run used Node 22.24.0.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 12: cover Preflight panel rows (25)

[batch-12-cover-panel-results.json](batch-12-cover-panel-results.json) was computed by [evaluate_cover_panel.py](evaluate_cover_panel.py) from two probe outputs: [batch-12-cover-fields-probe-output.json](batch-12-cover-fields-probe-output.json) (`probe-preflight-panel.cjs`, 10 cover-field rules, 13 values) and [batch-12-cover-boundary-probe-output.json](batch-12-cover-boundary-probe-output.json) (new `probe-cover-boundary-panel.cjs`, 12 length boundaries and 3 waiver rules). All 25 rows Pass in the live panel in Chromium 156.0.8078.79 on the approved build; each paired control was clean of the case's own line.

Note: `probe-preflight-panel.cjs` serves its argument as the web root, so pass `<subject>/dist`. The boundary probe is a draft added for this batch because the existing probe covers only the field rules; accepting it is a freeze decision, recorded here as a harness addition under the run authorization. The three baseline issues in the control panel are unrelated.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 13: C04 cache update (1)

[batch-13-cache-update-results.json](batch-13-cache-update-results.json) was computed by [evaluate_cache_update.py](evaluate_cache_update.py) from [batch-13-cache-update-probe-output.json](batch-13-cache-update-probe-output.json) (`probe-cache-update.cjs`; approved build and the Owner-approved candidate differing only in `build-info.json` and `sw.js`). `C04-offline/cache-update` Pass: the new worker activated, the old cache was deleted, the new cache `pageworks-cand001-33850aca` is present, the saved folio is retained and an offline reload opens it.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 14: cover engine rows (25)

[batch-14-cover-engine-results.json](batch-14-cover-engine-results.json) was computed by [evaluate_cover_engine.py](evaluate_cover_engine.py) from [batch-14-cover-engine-probe-output.json](batch-14-cover-engine-probe-output.json) (new draft `probe-cover-engine.mjs`: `runDocumentPreflight` through `tsx` on the approved subject, Node 22.24.0). It is the engine side of the batch 12 panel rows: 10 cover-field rules, 12 length boundaries and 3 waiver rules, 25 Pass, each paired control clean of the case's own line. The draft probe was added under the run authorization; accepting it is a freeze decision.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 15: status, approved-version, empty-chapter and table rows (10)

[batch-15-fixture-rules-results.json](batch-15-fixture-rules-results.json) was computed by [evaluate_fixture_rules.py](evaluate_fixture_rules.py) from [batch-15-fixture-rules-probe-output.json](batch-15-fixture-rules-probe-output.json) (new draft `probe-fixture-rules.mjs`). It runs the engine through `tsx` on the approved subject and the live Preflight panel in Chromium 156.0.8078.79, Node 22.24.0, on the freeze package's trigger and control fixture drafts (`pilot1-freeze-package/fixtures/`, SHA-256s recorded in the results), each swapped into the pinned round-trip Document.

8 Pass, 2 Fail. Status, approved-version and empty-chapter pass in engine and panel (the rows pin no clause; the subject tags them `C02 §5.4.1`, `C02 §5.4.1` and `E01 §5.1.3`). The two table engine rows fail on the clause, as the sign-off rows did in batch 08: the missing-Source check is pinned to `E05 5.4.6` and the blank-cell check to `E05 5.4.5`, but both are tagged `E05 §5.5` ("Code, Quotations, Callouts & Blocks"). Finding `PW-INSP-20261207-X01-TABLE`, issue [#275](https://github.com/Irvantri-Standards/standards-pageworks/issues/275) (R2). The two table panel rows pass: the panel names Ch. 1 and the control clears it, and the panel does not display the clause tag for these checks. That reading of the panel rows is a judgement for the Owner to confirm when signing.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 16: storage, import, skip-link, sticky Import and offline rows (19)

[batch-16-storage-import-results.json](batch-16-storage-import-results.json) was computed by [evaluate_storage_import.py](evaluate_storage_import.py) from two new draft probes: [batch-16-storage-import-probe-output.json](batch-16-storage-import-probe-output.json) (`probe-storage-import.cjs`: 4 `C02` import rows and 3 `C01` storage rows) and [batch-16-keyboard-runtime-probe-output.json](batch-16-keyboard-runtime-probe-output.json) (`probe-keyboard-runtime.cjs`: 6 `S01` skip-link rows, 2 `S02` sticky Import rows and 4 `C04` offline rows). Chromium 156.0.8078.79, Node 22.24.0, approved build `5370befa…` served from loopback, a fresh profile per case.

16 Pass, 3 Fail. All 7 storage and import rows pass, including the injected quota failure (alert with Dismiss, stored library bytes unchanged, persists until dismissed) and the same-code sibling cases. Both `S02` sticky Import rows pass (hidden from Tab at 479 collapsed, reachable and keyboard-activated at 480 and expanded). The four `C04` rows pass: cache `pageworks-5370bef-33850aca`, offline reload without failed requests, an offline edit that survives reload and reconnect, and a fresh manifest at the pinned SHA.

The three `S01` Fails are the defect already filed as [#230](https://github.com/Irvantri-Standards/standards-pageworks/issues/230) (finding `PW-INSP-20261207-O03`): `document-activate` (Enter on the skip link leaves focus on `BODY` and rewrites the hash to `#writing-surface`), and `deck-visible` and `deck-activate` (the Deck has no skip link). The Workspace skip link passes both rows. #230 was fixed by [#268](https://github.com/Irvantri-Standards/standards-pageworks/pull/268), which the Owner merged after this batch ran; the Fail outcomes are against `5370befa`.

Note: the `C02` JSON round-trip compares the Deck's slide titles and bodies read from the stored `presentation` or `draft` field, whichever the item carries.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 17: R02 gate rows (6)

[batch-17-gates-results.json](batch-17-gates-results.json) was computed by [evaluate_gates.py](evaluate_gates.py) from the captured output of the subject's own gates: [batch-17-check-static-output.txt](batch-17-check-static-output.txt) (`node scripts/check-static.mjs --check-dist`, the script behind `npm run check:static`) and [batch-17-e2e-output.txt](batch-17-e2e-output.txt) (`node scripts/e2e/verify-pageworks.mjs`, which serves the subject's `dist` through `vite preview`). Both ran in the approved subject checkout on Node 22.24.0 with Chromium 156.0.8078.79.

6 Pass. T1: 10 spacing tokens resolved. T2: 272 off-grid uses against a frozen baseline of 272 (the deviations stay findings). T3: 78 pairs checked, gate OK; the gate also reported that failing pairs shrank from 2 to 1 and that the baseline should be tightened. That is compliance with the ratchet, not normative colour conformance, and the remaining failing pair stays finding `PW-INSP-20261207-F09`. T6: 0 hard-fail retired terms; extended nomenclature 18 against a baseline of 18. T4: all four populated-Workspace groups at 320, 359, 360, 479 and 480 px passed, and the editor and workspace reflow checks passed. T5: the AssetInspectDialog traps Tab over 7 stops and restores focus on Escape. The whole e2e run exited 0.

Setup note: the subject's checkout does not carry `axe-core`, which the e2e script requires. I installed `axe-core@4.14.1` (the version `.github/workflows/e2e.yml` pins) into a separate scratch directory and put it on `NODE_PATH`, so the approved tree is unchanged. Playwright is the one the earlier batches used, not the workflow's pinned version. The first attempt, without `axe-core`, stopped on a module error before any check ran and is not a result.

## Batches 18 to 21 — scripts, types, utility contracts, browser downloads, and unit-test assertions (280 rows; executed by Antigravity under ADR 0041)

Executed on 2026-12-16 by **Antigravity** under Repository Owner appointment and decisions recorded in `#200#issuecomment-7771392409` and `ADR 0041` (amending `ADR 0030` for run `PAGEWORKS-PILOT1-200` only). Isolated detached worktree of frozen subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` built outside the repository using checksum-verified `Node v22.24.0` (`SHA-256 4263b6f7…`), `bun@1.4.5` (`SHA-256 815ab45e…`), `tsx 4.23.15`, and `pdf-lib 1.17.1`.

- **Batch 18 (19 rows — scripts, workflow, manifest, baselines, fixture, reachability):** `18 Pass`, `0 Fail`, `1 Blocked`. Built `dist/build-info.json` and `dist/sw.js` verified at runtime on `Node 22.24.0`; `INV:tests/fixtures/sample-workspace.pageworks.json/pinned-input` executed via `parseImportedFilesDetailed` (`sha256=cd43bd29…`, `0` accepted folios, explicit rejection error). `C04-provenance` is recorded honestly as `Blocked` because `5370befa` changed only docs/audit paths outside `live-smoke.yml` push triggers (no live-smoke run exists); Owner approved the ADR 0026 evidence-gap disposition (`ADR 0041`, citing CI `verify` run `48742284034` and local `dist/build-info.json`). Output: `batch-18-scripts-manifest-probe-output.json`, `batch-18-scripts-manifest-results.json`.
- **Batch 19 (19 rows — `src/types/pageworks.ts`):** `19 Pass`, `0 Fail`. All 19 shared type contracts verified in pinned source plus live `tsc --noEmit` exiting `0` on `Node 22.24.0`. Output: `batch-19-types-probe-output.json`, `batch-19-types-results.json`.
- **Batch 20 (44 rows — `src/utils/*` non-test contracts & 4 browser/DOM rows):** `44 Pass`, `0 Fail`. `40` Node runtime checks executed via `pilot1-storage-import-inputs/probe-utils-contracts.mjs` (`Node 22.24.0` + `tsx 4.23.15`) using the committed synthetic fixtures in `pilot1-storage-import-inputs/fixtures/`. `4` browser/DOM checks (`INV:src/utils/workspaceImport.ts/html` and the 3 `exportFiles.ts` download helpers) executed via `pilot1-storage-import-inputs/probe-utils-browser.mjs` using `playwright-core 1.66.0` (isolated scratch dir) driving headless Chrome `159.0.8154.58` on Windows x64 (`ADR 0026 E5` / `ADR 0041` disclosure). Probe fix disclosure: the initial draft of `probe-utils-contracts.mjs` read `.message` instead of `.error` on `checkLocalStorageBudgetForChars`, and `probe-utils-browser.mjs` waited 150 ms instead of waiting for `downloadBlobFile`'s 1000 ms `URL.revokeObjectURL` timer; both probe bugs were fixed and re-run cleanly (`41/41` and `4/4`). Output: `batch-20-utils-contracts-probe-output.json`, `batch-20-utils-browser-probe-output.json`, `batch-20-utils-contracts-results.json`.
- **Batch 21 (198 rows — `src/utils/*.test.ts` pinned assertions):** `198 Pass`, `0 Fail` across `5` files and `42 / 42` isolated `node:test` callbacks (`exportFiles.test.ts` 9/59, `exportScope.test.ts` 3/17, `pdfFinish.test.ts` 6/34, `preflight.test.ts` 13/48, `storage.test.ts` 11/40) executed individually via `node v22.24.0 --import tsx --test --test-name-pattern` with exact anchored regex-escaped patterns (`0` failures, no assertion short-circuit). Output: `batch-21-utils-tests-probe-output.json`, `batch-21-utils-tests-results.json`.
- **Drive upload note:** Antigravity's `gdrive` plugin hit a transient `403 RATE_LIMIT_EXCEEDED` on the shared OAuth project (`defaultPerMinutePerProject: 12000`). Per `CONTINUE.md` and `ADR 0041` Decision 6, the 9 synthetic Batch 18–21 evidence files are committed here with exact SHA-256 digests listed in `OWNER-RECEIPTS.md` for Owner-mediated upload to private folder `13WUKM6yQDxGX0RP78Wkjc5jFpMfqwoV7`; their `driveObjectId` fields in `attempts-draft.json` stay `OWNER-SET` until uploaded.

**Run total:** `562 / 562` rows executed (`551 Pass`, `10 Fail`, `1 Blocked`, `0 Pending`). Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.
