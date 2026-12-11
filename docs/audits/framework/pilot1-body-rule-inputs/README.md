# Pilot 1 Document body-rule inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 34 rows
(17 rules, each with an engine row and a Preflight panel row) to exact inputs, using approved subject
`5370befa4c5236036cdce9fa3c8fe098252de9cf`. The [recipe](body-rule-inputs.json) starts from the pinned Workspace
round-trip Document with the same control overrides as the structure batch, then appends one trigger text, or the
paired conforming control text, to the end of Chapter 3.

| Group | Rules |
| --- | --- |
| Chapters and summary | chapter-h1, summary-position |
| Tables | table-portrait, table-landscape, table-empty-header |
| Figures | figure-count, figure-alt, figure-missing, figure-remote, figure-format, figure-uri, figure-svg (two separate inputs) |
| References | footnote, xref-missing, xref-duplicate, xref-reserved |
| Sign-off | signoff (Name omitted and Role omitted as separate inputs) |

The fixture's own table has no Source line, so one baseline `Table 1 is missing a Source: line` issue appears in every
panel. Compare only each case's own message. Engine rows pass the fixture assets to `runDocumentPreflight`; panel rows
seed the same assets in the Workspace asset store. The remote-image input is inert text on the reserved
`example.invalid` host. The sign-off message is emitted under `E05 §5.8`; the row's pinned clause is reconciled at execution.

## Capability check

[probe-body.mjs](probe-body.mjs) is a draft probe, not an accepted harness; accepting any companion harness is a freeze
decision. Against the approved subject (engine through `tsx`, panel in Chromium 156.0.8078.79 on the subject's build from
a loopback origin), all 19 trigger inputs produced the expected message and rule tag in both paths, and every paired
control produced neither. Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
