# Owner decisions for run PAGEWORKS-PILOT1-200 (delegated to Claude's recommendation)

On 2026-12-12 the Owner listed four open items from batches 02, 03 and 07 and the four open product issues, and wrote: "Use your recommendation to solve these. Proceed to the next batch." This record states the recommendation applied for each item. It is the Owner's delegation, recorded by the Inspector; it does not change the frozen scope digest, the frozen Ledger or any role. The frozen Ledger bytes are untouched.

| Item | Decision applied | Effect |
| --- | --- | --- |
| Press MediaBox tolerance (batch 02) | ±0.5 mm per page, the same tolerance the A4 row already uses (`E01 §5.4.5`). The browser rounds the 230×317 mm sheet to whole points, which accounts for the 0.04 and 0.16 mm deviation. | `X04-press-box/media` becomes Pass. Batch 02 is re-evaluated: 21 Pass, 0 Fail. The raw probe output is unchanged. |
| Context viewport (batch 03) | The width in each row's state text governs (390 CSS px where it says so). The ledger context field reading 1440×900 is a metadata mismatch, not a different test. It is not edited, because editing the frozen Ledger would change the scope digest. | No outcome changes. The results record the width actually used. If a later Ledger version is frozen, its context viewport should follow the state text. |
| Cover metadata-panel overlap (batch 07) | Accept the row as run. The overlap message is shown when the Owner and Approver values far exceed their 60-character limits together with an over-tall title; the same input also trips the length and title-box checks, as the row text says. | `X01-rule/cover-fit-panel-panel` stays Pass with the stated disclosure. |
| Product issues #229, #230, #248, #255 | Fix each in its own branch and pull request after the run's execution batches, never inside the pinned subject. The approved subject `5370befa…` stays the run's subject, so the Fail outcomes recorded against it stand. After the fixes merge, a re-run of the affected rows on the new build is a separate, Owner-authorized run. | Issues stay open until their fix PRs merge. No Fail outcome is changed. |

Superseded: the "Undetermined" outcome for `X04-press-box/media` in the first version of `batch-02-pdf-results.json` (Drive copy `batch-02-pdf-results.json`). The corrected results are uploaded as `batch-02-pdf-results-v2.json`.
