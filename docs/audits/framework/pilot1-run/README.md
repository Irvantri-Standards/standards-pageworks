# Pilot 1 run records

Execution of run `PAGEWORKS-PILOT1-200` (frozen at scope digest `8cef6dd0…`, authorized by the Owner on 2026-12-12) on approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` with Node 22.24.0 and tsx 4.23.15. Evidence goes to the Owner's private Drive folder; these files are the synthetic, public-sanitized results.

## Batch 01: X02 export rows (17)

[batch-01-x02-export-results.json](batch-01-x02-export-results.json) was computed by [evaluate_x02_export.py](evaluate_x02_export.py) from the probe output [batch-01-x02-export-probe-output.json](batch-01-x02-export-probe-output.json) (`probe-export.cjs`, Chromium 156.0.8078.79). Outcomes: 17 Pass, 0 Fail (six Press status rows, three Digital and three Press range rows, section scope, and Press Preview scope, trim, bleed and crop).

Two judgments are stated in the results: the Press Preview draws no separate bleed outline, so the 3 mm bleed row passes on crop-mark geometry (marks end 3 mm outside the trim edge) and the preview label. A reviewer who wants a drawn bleed zone should read that row as Judgment.

These outcomes are not yet entered as attempts in the frozen Ledger; that step needs evidence receipts and is done after the batches. Dispositions in the frozen Ledger remain Pending.
