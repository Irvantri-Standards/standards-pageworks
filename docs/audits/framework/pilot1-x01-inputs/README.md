# Pilot 1 X01 rule, gate, quick-fix and press-raster inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 12 rows to exact
inputs, using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`: three pure-rule rows (cover title fit, cover panel
fit and page overflow, each paired with a conforming control), three matching Export-check rows, the Document and Deck print
gates, three Preflight quick fixes (insert `Source:`, demote H1, sanitize a repairable SVG) and the Press raster guard. The
[recipe](x01-inputs.json) gives each row's fixtures, setup, locator, theme and expected state. The invalid inputs are injected
into the pinned Approved Document and Deck bundles as JSON, because the cover controls limit entry.

## Capability check

[probe-engine.ts](probe-engine.ts) runs the pure rules under `node --import tsx`; [probe-x01.cjs](probe-x01.cjs) drives the
built subject in Chromium 156.0.8078.79. Both are draft probes, not accepted harnesses; accepting any companion harness is a
freeze decision. On the approved subject these rows behaved as the rows expect:

- Each pure rule adds one issue with tag `E01 §5.5.5` (`cov-title` or `cov-owner`) or `E01 §5.2` for the violating input and
  none for the control or a null fit.
- A long cover title and subtitle (within field limits), and a 90-line code block in chapter 1, each name the affected section in
  the Export checks, block both prints, and clear when the input is restored.
- With an issue in Chapter 2, print is blocked for All sections, eligible for Section only (Cover) and blocked again for All
  sections; Fix clears it. A Deck slide with no headline disables Deck print until the title is restored.
- Each quick fix changed only the intended chapter (or workspace asset, for the SVG) and cleared its issue.
- A PNG figure blocks Press while Digital stays eligible; a valid local SVG leaves both eligible.

One input needs the Owner's attention at freeze. The cover metadata-panel overlap (`cover-fit-panel-panel`) appeared only when
the Owner and Approver values were injected far past their 60-character field limits together with an over-tall title, so the
same input also lists the length checks and the title-box check. I could not isolate the overlap with in-limit values: the panel
is bottom-anchored and the title box tops out above it. The row's pass or fail should be read with that in mind.

Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
