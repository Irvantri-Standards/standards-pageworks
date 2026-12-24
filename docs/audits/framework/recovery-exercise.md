# Disposable recovery-exercise protocol (preparation only)

> **Update, 2026-12-24:** [ADR 0046](../../adr/0046-end-drive-evidence-trial.md) ends the Google Drive trial. This exercise will not be run.

**Status:** preparation only; no step in this document has been executed. No external upload, Drive mutation (create, trash, restore, permanent delete), permission change, or spending is authorized by this commit. Governed by [ADR 0026](../../adr/0026-pilot-inspection-scope-assurance-and-evidence-policy.md) `§E6`–`§E7` and [ADR 0027](../../adr/0027-self-re-review-default-upstream-activation.md); basis `#172`'s day-0 synthetic trial ([2026-12-09T00:41:06Z](https://github.com/Irvantri-Standards/standards-pageworks/issues/172#issuecomment-7536134236)) and retention/custody assessment ([2026-12-09T12:19:19Z](https://github.com/Irvantri-Standards/standards-pageworks/issues/172#issuecomment-7550762490)); refs `#181`.

## 1. Purpose

`#172 §D3` demonstrated 5/5 exact-byte, same-owner, day-0 retrieval of a five-file synthetic corpus already resident in the existing owner-only Drive folder, and recorded that Drive's purgeable-revision and trash behavior (head revision never auto-purged; superseded non-`keepForever` revisions usually purgeable after 30 days; trashed files auto-delete after 30 days and must not serve as an access-revocation control) comes from Google's published documentation, not an observed test on this account. This protocol specifies a **separate, disposable** exercise of Drive's trash/restore path on throwaway copies, so that a future authorized run can observe actual restore behavior on this account without touching the retained day-0/day-7/day-30/day-90 trial corpus or its receipt.

## 2. What this protocol does not touch

- The five originals and `trial-receipt.json` already recorded in `#172` (`measurement.json`, `run.log`, `synthetic-image.png`, `synthetic-trace.zip`, `synthetic.pdf`; total 3,248 bytes; receipt 3,562 bytes; SHA-256 values as recorded in `#172`'s 2026-12-09T00:41:06Z and 10:37:33Z comments) are **not** read, moved, renamed, trashed, or deleted by this exercise. They remain pinned to the proposed day 7/30/90 checkpoints (2026-12-16, 2027-01-08, 2027-03-09) recorded in `#172`.
- No existing sharing, permission, retention-lock, or credential setting changes.
- No new paid service, storage tier, or quota purchase; the exercise fits within the Owner-confirmed existing 2 TB entitlement at zero incremental cost.

## 3. Disposable scope (to be created only on separate authorization)

1. A new Drive subfolder distinct from the retained trial folder — proposed name `Inspection Evidence/Pageworks/_disposable-recovery-exercise-<date>/` — created owner-only, no sharing, directly under the same parent the Owner already approved for the retained trial (`#172`, 2026-12-09T00:41:06Z).
2. Five freshly generated synthetic files inside it, independent byte content from the retained originals (not copies of the retained files, so a restore-path failure can never be mistaken for retained-evidence loss): a JSON measurement, a text log, a PNG image, a ZIP trace, and a PDF, matching the retained corpus's five content types for comparability. Generation method, exact byte count, and SHA-256 of each file are recorded in the exercise log at execution time, before upload.
3. One manifest file listing the five disposable items' names, byte counts, and SHA-256, analogous to the retained trial's receipt but explicitly labeled `disposable-recovery-manifest.json` so it is never mistaken for a fourth authoritative run artifact or for the retained receipt.

## 4. Deletion / restore cycle (single target, to be executed only on separate authorization)

1. Upload the five disposable files and the manifest; record Drive file IDs, revision IDs, and upload-time SHA-256 for each (connector-reported and independently recomputed from the uploaded bytes where the connector allows re-download before the next step).
2. Trash exactly one disposable item — the disposable text log — using Drive's trash action (not permanent delete). Record the trash timestamp and confirm, by listing, that the item now reports as trashed and that the remaining four disposable items and the manifest are unaffected.
3. Restore the trashed item from trash. Record the restore timestamp, re-download the restored bytes, and recompute SHA-256 against the pre-trash value recorded in step 1. Exact match is the step's pass condition; any mismatch, missing file, or restore failure is Fail, not Blocked, because the action was attempted and completed with an observable result.
4. Leave the remaining four disposable items and the manifest untouched through step 3, so the exercise log can additionally record their post-cycle metadata (revision count, `keepForever` state) as a same-session control.

## 5. Acceptance

- Pass: the trashed item is restorable from trash within the same session, the restored bytes are byte-identical (SHA-256 match) to the pre-trash upload, and no disposable or retained file outside the single trashed item is affected.
- Fail: the restored bytes mismatch, the item cannot be restored, or any disposable/retained file other than the single targeted item is altered. A Fail here is an executed, informative result about Drive's trash/restore behavior on this account, not evidence of a defect in this repository's tooling or process; it is reported as a finding against `ADR 0026 §E7`'s retention assumptions, not silently retried into a Pass.
- Blocked: the exercise cannot be executed at all (no authorization, no Drive access, quota exhaustion observed before any action) — recorded with the blocking prerequisite, not scored as Pass, Fail, or N/A.
- This exercise observes one account's trash/restore path once; it does not, by itself, establish long-term (annual-horizon) durability, independent-reviewer access, or revocation/expiry behavior, none of which are in its scope.

## 6. Custody

- Owner-only access throughout; no sharing link, collaborator grant, or credential is created or changed by this exercise.
- The same single accepted identity that performs the retained day-0/7/30/90 trial (per the Owner's #172 2026-12-09T12:23:02Z direction: self-re-review is the default; independent review only on explicit Owner order or an unresolved two-pass blocker) may execute and self-re-review this exercise; mislabeling same-author execution as independent retrieval remains prohibited (`ADR 0026 §E6`, retained).
- The exercise log (manifest, timestamps, file/revision IDs, hashes) is recorded as a dated comment on `#181` or a successor issue, not as a new authoritative run artifact; private Drive file/revision identifiers stay out of public issue text, consistent with the retained trial's receipt handling.

## 7. Retention and cleanup

- Disposable items are not evidence of record and carry none of `ADR 0026 §E7`'s 15-month/annual-cadence retention requirement. Maximum dwell time before cleanup is the same working session the exercise runs in, or 24 hours, whichever is shorter.
- Cleanup permanently deletes (not merely re-trashes) all five disposable items and the manifest once the acceptance outcome (§5) is recorded, verified by a post-cleanup listing showing zero residual disposable items, including zero items left in trash from this exercise.
- If cleanup cannot be verified (e.g., a disposable item remains in trash past its 30-day auto-delete window without confirmed permanent removal), record that as an open follow-up on the governing issue rather than treating the exercise as closed.
- Cleanup of the disposable items is independent of, and must not be read as authorizing, any cleanup of the retained day-0/7/30/90 trial corpus, which remains governed solely by `ADR 0026 §E7` and the Owner's separate approval.

## 8. Authorization gate

Executing any step in §3–§4 (creating the disposable folder/files, uploading, trashing, or restoring) requires a separate Owner authorization that names this document and the exact date of execution, consistent with `ADR 0024 §7` and `ADR 0026 §E6`'s requirement that any new upload or permission change have its own scope. This commit records the protocol only.
