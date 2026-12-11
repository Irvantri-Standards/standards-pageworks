# Pilot 1 component inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 21 `INV:src` component
rows (named buttons, one radio and one input in the Document and Deck export panels and the Preflight panel) to exact inputs,
using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`. The [recipe](component-inputs.json) gives, for each row,
the fixture, the setup, the locator and the expected state. Document rows use the pinned Approved Document and Deck rows the
pinned Approved Deck. Branch rows use a one-rule variant of each: the Document gets the line `# Injected chapter heading` in
section ch3 (one E05 §5.2.2 issue), and the Deck gets an empty slide 1 title with slide 2 active (one E04 §5.2.1 issue).

Every row is activated from the keyboard: focus the control and press Enter (Space for the radio, typed text for the page
range). The expected state is the accessible name plus the resulting state: a print call, a file chooser, a download, the
visible panel, the page counter, the checked radio, the input value, or the active section or slide.

## Capability check

[probe-components.cjs](probe-components.cjs) is a draft probe, not an accepted harness; accepting any companion harness is a
freeze decision. Against the approved subject's build in Chromium 156.0.8078.79, all 21 rows (22 observations, because the
Preflight `entry.onFix` row covers a Document and a Deck control) behaved as the recipe states, for example Press preview
becoming Hide preview, Next moving 1/10 to 2/10, and Fix opening section ch3 or slide 1.

The Deck control is named Fix in the Export panel but Jump (another slide active) or Edit (the active slide) in the Preflight
panel, so the recipe names the control by the state it is in.

## Discrepancy for the Owner

Rows whose state text says 390 CSS px carry a ledger context viewport of 1440×900. I did not change the context viewport,
because it is not an input field; the recipe uses the width in the state text. Please decide at freeze whether the context
viewport should follow the state text.

Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
