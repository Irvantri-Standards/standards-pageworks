# Pilot 1 Deck rule inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 8 rows
(four E04 rules, each with an engine row and a Preflight panel row) to exact inputs, using approved subject
`5370befa4c5236036cdce9fa3c8fe098252de9cf`. The [recipe](deck-rule-inputs.json) starts from the pinned Workspace
round-trip Deck and lists one-field mutations with paired conforming controls.

| Rule | Trigger | Control |
| --- | --- | --- |
| deck-headline | blank slide 1 headline | unmodified Deck |
| deck-lines | 13 nonblank body lines on slide 2 | 12 lines |
| deck-attribution | footer note and Owner both blank | each restored independently |
| deck-fit | long headline and 12 dense lines on slide 2 | unmodified Deck |

Engine rows call `runPresentationPreflight`. For deck-fit the overflow set is a browser measurement, so the engine row
passes the overflow slide ID to `addSlideOverflowIssues` and the panel row observes the real render. Panel rows seed the
Deck, open `/#deck/pilot1-roundtrip-deck` with the light theme and activate `#btn-deck-tab-preflight`.

## Capability check

[probe-deck.mjs](probe-deck.mjs) is a draft probe, not an accepted harness; accepting any companion harness is a freeze
decision. Against the approved subject (engine through `tsx`, panel in Chromium 156.0.8078.79 on the subject's build from
a loopback origin), every trigger produced its message and rule tag in both paths, including the real render overflow,
and no control did. Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
