# Pilot 1 Distribution and Revision History inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 14 rows
(seven E01 §5.1.4 and related rules, each with an engine row and a Preflight panel row) to exact inputs, using
approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`. The
[recipe](structure-preflight-inputs.json) starts from the pinned Workspace round-trip Document. The control sets the
approver and the cover version `v0.3.0`, so the first revision row matches and the control has no Distribution or
Revision History issue. Each case changes only the listed draft paths and expects the listed message and rule tag.

| Rule | Cases |
| --- | --- |
| recipient-field | blank Name, Role or Organization on the first row |
| missing-revision | zero revision rows |
| revision-field | blank version, date, type, summary or approver |
| revision-version | `1.2`, `v0.0.0` |
| revision-top-version | `v0.4.0` against cover `v0.3.0` |
| revision-date | `2026-02-30` |
| revision-type | `Draft` |

Engine rows call `runDocumentPreflight` with the draft's cover, sections, rows and the two export flags. Panel rows seed
the same draft, open the Document route with the light theme and activate the Preflight tab.

## Capability check

[probe-structure.mjs](probe-structure.mjs) is a draft probe, not an accepted harness; accepting any companion harness
is a freeze decision. Against the approved subject (engine through `tsx`, panel in Chromium 156.0.8078.79 on the
subject's build from a loopback origin), all 14 case values produced the expected message and rule tag in both paths and
neither control did. Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
