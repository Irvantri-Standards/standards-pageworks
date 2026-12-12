# Pilot 1 run records

Execution of run `PAGEWORKS-PILOT1-200` (frozen at scope digest `8cef6dd0…`, authorized by the Owner on 2026-12-12) on approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` with Node 22.24.0 and tsx 4.23.15. Evidence goes to the Owner's private Drive folder; these files are the synthetic, public-sanitized results.

## Batch 01: X02 export rows (17)

[batch-01-x02-export-results.json](batch-01-x02-export-results.json) was computed by [evaluate_x02_export.py](evaluate_x02_export.py) from the probe output [batch-01-x02-export-probe-output.json](batch-01-x02-export-probe-output.json) (`probe-export.cjs`, Chromium 156.0.8078.79). Outcomes: 17 Pass, 0 Fail (six Press status rows, three Digital and three Press range rows, section scope, and Press Preview scope, trim, bleed and crop).

Two judgments are stated in the results: the Press Preview draws no separate bleed outline, so the 3 mm bleed row passes on crop-mark geometry (marks end 3 mm outside the trim edge) and the preview label. A reviewer who wants a drawn bleed zone should read that row as Judgment.

These outcomes are not yet entered as attempts in the frozen Ledger; that step needs evidence receipts and is done after the batches. Dispositions in the frozen Ledger remain Pending.

## Batch 02: PDF rows (21)

[batch-02-pdf-results.json](batch-02-pdf-results.json) was computed by [evaluate_pdf.py](evaluate_pdf.py) from [batch-02-pdf-probe-output.json](batch-02-pdf-probe-output.json) (`probe-pdf.cjs`) and [batch-02-crop-output.json](batch-02-crop-output.json) (`measure-crop.py`), on Node 22.24.0 and Chromium 156.0.8078.79 against the approved subject. Outcomes: 20 Pass, 0 Fail, 1 Undetermined.

- `X04-press-box/media` is Undetermined. The finished MediaBox is 230.04 × 317.16 mm on every page (+0.04 and +0.16 mm). The row states no tolerance and the freeze set none; the tolerance is the Owner's to set. If the Owner requires an exact match it is a Fail and needs a finding and an issue; if the Owner sets a tolerance of at least 0.2 mm it is a Pass.
- `X04-press-box/crop` passes on a judgment: all eight mark lines sit within 0.25 mm of the 10 mm trim lines (line width 0.2 mm, pixel 0.1 mm), and the row states no tolerance.
- `X04-finish/*-metadata` compares keywords ignoring comma separators, because pdf-lib stores them as one space-separated string.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.

## Batch 03: component rows (21)

[batch-03-components-results.json](batch-03-components-results.json) was computed by [evaluate_components.py](evaluate_components.py) from [batch-03-components-probe-output.json](batch-03-components-probe-output.json) (`probe-components.cjs`, keyboard activation, Chromium 156.0.8078.79, Node 22.24.0). Outcomes: 21 Pass, 0 Fail. Each row checks the accessible name and the resulting state the recipe names.

Open note for the Owner (unchanged from the input binding): rows whose state text says 390 CSS px carry a ledger context viewport of 1440×900; the probe used the width in the state text. The Deck control reads Fix in the Export panel and Jump in the Preflight panel; the recipe names it by the state it is in.

Outcomes are not yet entered as attempts in the frozen Ledger. Dispositions remain Pending.
