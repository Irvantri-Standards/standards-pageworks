# Pilot 1 cover Preflight panel inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200)
binds 25 browser rows for the Document cover rules to exact inputs, using approved subject
`5370befa4c5236036cdce9fa3c8fe098252de9cf`. It reuses the existing
[cover preflight](../pilot1-storage-import-inputs/cover-preflight-inputs.json) and
[cover boundary](../pilot1-storage-import-inputs/cover-boundary-inputs.json) recipes and the pinned
Workspace round-trip fixture. The new [panel recipe](cover-panel-inputs.json) adds the route, the tab control,
the panel locator and the theme.

| Family | Rows | Source recipe |
| --- | --- | --- |
| Cover fields | 10 (`title` to `approver`) | cover preflight |
| Length boundaries | 12 | cover boundary |
| Waiver | 3 | cover boundary |

For each case, seed the Workspace library with the fixture items in a fresh profile with the light theme and the
declared viewport, change only the listed cover fields before the first navigation, open the Document route and
activate the Preflight tab. Compare the panel text with the paired control panel. All ledger dispositions remain Pending.

## Capability check

[probe-preflight-panel.cjs](probe-preflight-panel.cjs) is a draft probe, not an accepted harness; accepting any
companion harness is a freeze decision. Against the approved subject's build served from a loopback origin in
Chromium 156.0.8078.79, all 10 cover-field cases, the 12 maximum and maximum-plus-one length pairs and the 5 waiver
values showed the expected message with its rule tag in `#pw-doc-preflight-panel`. The paired control never did.
The control panel always lists three unrelated baseline issues, so compare only the case's own line.
Execution re-observes all of this; nothing here is a result.
