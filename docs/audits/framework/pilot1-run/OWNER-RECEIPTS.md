# What the Owner (or the named verifier) must set before outcomes become Ledger attempts

Status after batch 21 (execution complete): `562` of `562` rows executed (`551 Pass`, `10 Fail`, `1 Blocked`). Batches `01–17` (`282` rows: `272 Pass`, `10 Fail`) were executed by `Claude (Code / Web)`; Batches `18–21` (`280` rows: `279 Pass`, `0 Fail`, `1 Blocked`) were executed by `Antigravity` under Owner appointment (`#200#issuecomment-7771392409`, `ADR 0041`). [attempts-draft.json](attempts-draft.json) holds one unsigned draft attempt per executed row, built by [build_attempt_drafts.py](build_attempt_drafts.py) from all 21 batch result files. It is not a Ledger edit and is not schema-valid on purpose. Nothing in it is a disposition: every row stays `Pending` in the frozen Ledger (editing it would change the scope digest `8cef6dd0…`).

## What the draft already carries, per row
`expected`, `actual`, `measurement`, `grade: Measured`, a reproduction pointer, the evidence files with their Drive object ID and SHA-256 (private folder, owner-only), the Fail rows' finding ID and issue link, and a candidate recorded-at time (the commit time of the batch record).

## What only you or the verifier can set (marked `OWNER-SET`)
1. **Evidence receipts**, per evidence file (the schema's `v2Evidence`):
   - integrity: confirm the Drive copy's SHA-256 equals the repo copy's (the digests are in the draft);
   - access: confirm the folder stays private to you (no link, no sharing);
   - retention: state the retention period and where it is recorded;
   - sanitization and classification (`restricted` or `public-sanitized`): the files contain only synthetic fixture content and URLs on `127.0.0.1`; classification is your call.
2. **Executor identity** (`executorId`) and the exact **execution timestamp** per batch (the probe-run time; the draft only has the record's commit time).
3. **Fixture pins and build references** (`fixturePins`, `build`): a manifest reference for build `5370befa…` and a byte reference for each fixture ID. These come from the frozen package; you decide the form.
4. **Issue references** for the Fail rows as byte references (the schema wants an artifact or git-file reference, not a URL): #229, #230 (also the three S01 skip rows), #248, #255, #275.
5. **Dispositions** (`Pass`, `Fail`) and the `currentAttemptId` per row, and the change of Ledger state from frozen to executing. I do not set these.
6. **The trust digest and any attestation** that closes the run, and **closure confirmation** for each Fail finding (`G03 §5.7.5`; I authored fix PRs for three of them, so I cannot close those).

## Known caveats to weigh when signing
- Batch 02 is recorded under the ±0.5 mm press tolerance you set (`OWNER-DECISIONS.md`); the Drive copy `batch-02-pdf-results-v2.json` is the one the draft cites, and the file `batch-02-pdf-results.json` (pre-tolerance) is also in the folder.
- Batch 17 ran the subject's own `check-static.mjs` and `e2e/verify-pageworks.mjs`; the e2e needed `axe-core`, which the subject does not carry, so I installed 4.14.1 (the version `.github/workflows/e2e.yml` pins) in a separate directory and left the approved tree unchanged.
- The probes are draft harnesses, not accepted ones; accepting them is a freeze decision.
- Batch 12 added `probe-cover-boundary-panel.cjs` for the 12 length and 3 waiver rows.
- Ten Fail outcomes stand against `5370befa`; fixes for #229, #230, #248, #255 and #275 have merged (#269, #268, #270, #266 and #280 respectively). A re-run on a fixed build needs your separate authorization.
- `0` rows remain unexecuted (`562 / 562` executed). `C04-provenance` (Batch 18) is recorded as `Blocked` (no live-smoke run exists for docs-only commit `5370befa`), paired with Owner ADR 0026 gap acceptance (`ADR 0041` Decision 3, citing CI `verify` run `48742284034` and local `dist/build-info.json`).
- Batches 18–21 were executed by `Antigravity` on Windows x64 with verified `Node 22.24.0`, `bun@1.4.5`, `tsx 4.23.15`, `pdf-lib 1.17.1`, and headless Chrome `159.0.8154.58` for the `4` Batch 20 browser/DOM rows (`ADR 0026 E5` / `ADR 0041`).
- **Drive upload verified & moved (`2026-12-16`):** All 9 Batch 18–21 synthetic JSON files were independently verified (`9/9` exact byte size and SHA-256 parity, owner-only permissions) and moved into private folder `13WUKM6yQDxGX0RP78Wkjc5jFpMfqwoV7` (`inheritedPermissionsDisabled: true`):
  - `batch-18-scripts-manifest-probe-output.json` (`1Icc_Z39GQNfN6f1YKO65jfCMAALV53sY`, `1,123` bytes, `sha256: dda897377dbcafde16a2d3148c7f6b670a06e0372a75843992080e53c0bb4b58`)
  - `batch-18-scripts-manifest-results.json` (`1KVoTwCV_w-jk9A36fZZfscRQToNUCmBv`, `10,611` bytes, `sha256: 2a39d0f1149415d6b21e3c0b6d71011f00fc382443232d9463bed864a30d530b`)
  - `batch-19-types-probe-output.json` (`1hozdf9-huDqXyFPhofPZoQjVRuptwzvP`, `497` bytes, `sha256: dc8a86507a2f5a779ba34bbfaccb24417062f690bf607088768afa6eebd34381`)
  - `batch-19-types-results.json` (`1bzJwTvWO0Wx3F2KHrdz0qaQfUUimMISv`, `11,344` bytes, `sha256: 189ecb8e036f2ab26cc39b7fc030bbb43f41144796c802186e3b502859bd4cae`)
  - `batch-20-utils-contracts-probe-output.json` (`19tDPRouwuLEYdpUe4XEYLc5JsfNq3h1r`, `9,585` bytes, `sha256: cd7dcdd396a31e8bae6e906e4538ba83e548db21aec944123a6d24f9b6e13051`)
  - `batch-20-utils-browser-probe-output.json` (`1LO7TuyMz6ofb95I88cPSP8Y7YmcuQSNF`, `1,341` bytes, `sha256: 77a3b1a2e6fcb315912a934f2e39ec798dbe27b0b80446e8f95894a53272bb28`)
  - `batch-20-utils-contracts-results.json` (`1oc4K1pbZN2aUdOQUKwXI0Q5oPR0ri4JT`, `22,712` bytes, `sha256: 46b4954d637595eba8a06611bd791da20c22b2ef333aa6ab6aedb9a711312528`)
  - `batch-21-utils-tests-probe-output.json` (`10SezlDt3utbKIABpFekgzkS8348XTjsR`, `39,165` bytes, `sha256: 37bdf2052d5282275cb3462c76a636ea5adb679d87134716f9b25081854ef6c2`)
  - `batch-21-utils-tests-results.json` (`1ekH_wL_0GK6Jaesg5TIZFeYLLQGHUoSA`, `166,214` bytes, `sha256: e5409542ff3874535010007eeca0e3af8f87c1719f80765b74dc9786e52d8723`)
- **Finalized package assembled (`2026-12-16`):** See [pilot1-finalized/README.md](../pilot1-finalized/README.md) (`validate.py --mode finalized` exit `0`, `trustSha256: a15d6f08846524f73ce2faf8ab808cb807001523276412956c2a37954aed37d0`) and [2026-12-16-pilot1-targeted-inspection-report.md](../../2026-12-16-pilot1-targeted-inspection-report.md).
