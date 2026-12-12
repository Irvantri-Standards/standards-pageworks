# What the Owner (or the named verifier) must set before outcomes become Ledger attempts

Status after batch 17: 282 of 562 rows executed (272 Pass, 10 Fail). [attempts-draft.json](attempts-draft.json) holds one unsigned draft attempt per executed row, built by [build_attempt_drafts.py](build_attempt_drafts.py) from the batch result files. It is not a Ledger edit and is not schema-valid on purpose. Nothing in it is a disposition: every row stays `Pending` in the frozen Ledger (editing it would change the scope digest `8cef6dd0…`).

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
- Ten Fail outcomes stand against `5370befa`; fixes for #229, #230, #248 and #255 are merged (#269, #268, #270, #266; checked 2026-12-12), #275 is closed with no fix on `main`, and a re-run on a fixed build needs your separate authorization.
- 280 rows are not executed (242 `INV:src/utils`, 19 `INV:src/types`, and a few scripts, workflow and manifest rows). They need new probes or source-inspection records.
