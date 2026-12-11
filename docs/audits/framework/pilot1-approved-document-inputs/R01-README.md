# Pilot 1 R01 inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 15 `R01` rows to exact
inputs, using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`: sticky search tab order (`R01-F02`), the gutter
trigger (`R01-F03`), the status-filter End key (`R01-F05`), eight Deck label associations, two inline renames in the dark
theme (`R01-F10`), the skip link (`R01-O03`) and the Cmd/Ctrl+K shortcut (`R01-O07`). The [recipe](r01-inputs.json) gives each
row's fixture, setup, locator, theme and expected state.

## Capability check

[probe-labels.cjs](probe-labels.cjs) is a draft probe, not an accepted harness; accepting any companion harness is a freeze
decision. Against the approved subject's build in Chromium 156.0.8078.79, these rows behaved as the rows expect: the sticky
search is reached with two Tab presses and filters six folios at 320, 359, 360, 479 and 480 px; End reaches Deprecated fully
in view and Enter selects it with focus back on the trigger; all eight Deck labels are associated with exactly one control and
focus it on click; both inline rename inputs show a solid 2px outline in the dark theme; Ctrl+K focuses `#omnisearch-input` in
the Document and the Deck with no dialog mounted.

## Differences from the rows' expectations (draft observations, not results)

- `R01-F03/gutter`: at 320, 390 and 639 px the gutter trigger's left edge is at x = -12, outside the viewport and its clipping
  ancestors. At 640 px it is at x = 4 and fits. The menu opens at all four widths.
- `R01-O03/skip`: the Document has a skip link, but activating it sets the hash to `#writing-surface` and leaves focus on the
  body, because `main#writing-surface` has no `tabindex`. The Deck has no skip link.

I did not change the subject or the rows; execution records the measured result.

Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
