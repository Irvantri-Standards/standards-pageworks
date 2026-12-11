# Pilot 1 Approved-document inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 17 rows to exact
inputs, using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`, and pins a second fixture:
[approved-document.pageworks.json](approved-document.pageworks.json), a clean synthetic Document with status Approved,
version v1.0.0, one Revision History row and 10 pages. It is the pinned Workspace round-trip document plus those
approval fields and a source line under its table. Its engine preflight returns no issues.

| Rows | Count | Input |
| --- | --- | --- |
| `X02-press/status-1` to `status-6` | 6 | Set the named status on the Cover, then read `#btn-print-press-pdf` in Export |
| `X02-digital/digital-*`, `X02-preview/press-*` | 6 | Whole, custom (`1-2`) and invalid (`99`) range |
| `X02-digital/section-scope` | 1 | Section only, `#export-section-trigger`, Cover |
| `X02-preview/preview-scope`, `-trim`, `-bleed`, `-crop` | 4 | `#btn-press-preview` and the `.pw-press-preview` geometry |

The [recipe](approved-document-inputs.json) gives each setup, expectation and observation step.

## Capability check

[probe-export.cjs](probe-export.cjs) is a draft probe, not an accepted harness; accepting any companion harness is a
freeze decision. Against the approved subject's build in Chromium 156.0.8078.79 at 1440×900:

- Press print reads Locked and is disabled for Planned, Draft, In Review, Sync Required and Deprecated, and is enabled for
  Approved; the checks box reads that all preflight checks pass for each.
- Whole and custom `1-2` ranges enable the digital, press and preview buttons ("All checks pass on pages 1–2"); `99` and
  `abc` show "Enter valid pages (1–10) to run scoped checks." and disable them.
- Section only with Cover prints Cover (p. 1) only.
- The Press Preview sheet is 230 × 317 mm, the trim rectangle is 210 × 297 mm inset 10 mm, and the eight crop marks are
  5 × 0.2 mm, span 2–7 mm from the sheet edge and sit on the trim line, so each ends 3 mm before the trim.

Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
