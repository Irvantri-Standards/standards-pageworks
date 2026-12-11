# Pilot 1 S07 and S03 inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 20 rows to exact
inputs, using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`: six delete-confirmation rows (`S07-primitives`
Workspace, Document and Deck, cancel and confirm), six Cmd/Ctrl+K search rows (empty, select, dismiss for Document and Deck),
seven dark-theme focus rows at 390×844 (`S07-focus`) and the `S03-row-actions/keyboard` row. The [recipe](s07-inputs.json)
gives each row's fixture, setup, locator, theme and expected state. Workspace rows import the six T4 Markdown folios through
the app, Document and Deck rows use the pinned Approved Document and Deck.

## Capability check

[probe-s07.cjs](probe-s07.cjs) is a draft probe, not an accepted harness; accepting any companion harness is a freeze decision.
Against the approved subject's build in Chromium 156.0.8078.79 these rows behaved as the rows expect:

- The native `<dialog>` delete confirmation opens with focus on Cancel. Cancel keeps six rows (Workspace) or three chapters or
  slides; Delete removes only the targeted folio, chapter or slide.
- Ctrl+K focuses `#omnisearch-input`; a query with no matches shows "No matching actions, folios, clauses, or figures." and
  keeps focus; a matching result is reached by Tab and Enter opens the chapter or slide; Escape dismisses the search.
- The row Actions menu opens by keyboard, Escape closes it, and the selection is unchanged.
- Every dark-theme focus stop measured has a 2px solid outline, 1px offset and an opaque color.

After a search result is chosen, and after Escape, focus rests at the top of the editor (the skip link or the sidebar header)
rather than on the result or the input. The row text allows the implemented interaction, so I recorded it without judging it.

Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
