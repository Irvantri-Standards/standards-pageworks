# Pilot 1 select interaction inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 24 rows
(`S07-primitives` open, select and escape cases for eight select controls) to exact inputs, using approved subject
`5370befa4c5236036cdce9fa3c8fe098252de9cf`. The [recipe](select-inputs.json) lists, for each control, the route, the
setup steps, the trigger locator and the keyboard script, for the wide `1440×900` and the compact `390×844` viewport.

| Host | Controls |
| --- | --- |
| Workspace | `#filter-status-trigger`, `#filter-format-trigger`, `#sort-library-trigger` |
| Document | `#cov-status-trigger` (open Cover), `#toc-depth-trigger` (open Table of Contents), `#export-section-trigger` (Export tab, Section only) |
| Deck | `button[aria-label="Deck status"]` (Edit deck metadata), `button[aria-label="Layout"]` |

Compact differs for four controls. Document sections and Deck properties are reached through `#btn-compact-left-drawer`,
the Document export scope is the `#export-scope-menu-trigger` menu opened from `#btn-compact-export`, and the compact
drawer needs about 0.8 s to settle before keyboard input is reliable (an earlier probe run without that wait failed).

Keyboard scripts: open = focus and Enter; select = open, ArrowDown, Enter; escape = open, Escape. The probe checks the
expanded state, a visible listbox with one selected option, the committed text, and focus returning to the trigger. The
rows' host-state check (for example the filtered folios) is observed at execution.

## Capability check

[probe-select.cjs](probe-select.cjs) is a draft probe, not an accepted harness; accepting any companion harness is a
freeze decision. Against the approved subject's build in Chromium 156.0.8078.79, all 16 viewport and control pairs passed
open, select and escape. Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
