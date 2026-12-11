# Pilot 1 technical utility inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 10 technical
rows to exact inputs, using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`. The
[recipe](technical-util-inputs.json) lists each input and the relation or value the source states. The probe computes
each expectation independently of the function under test.

| Rows | Input | Expectation |
| --- | --- | --- |
| exportScope full, section, pages, invalid | the pinned Workspace round-trip Document pages and two synthetic issues | scope label, issues in scope, valid and invalid page ranges including the last page and one past it |
| pdfFinish width and height | `PRESS_SHEET_WIDTH_PT`, `PRESS_SHEET_HEIGHT_PT` | `230` and `317` mm times `72 / 25.4` |
| countWordsInText | empty, whitespace, three words | 0, 0, 3 |
| stripMarkdownSyntaxForWords | heading, bold, italic, labelled link | markers removed, link replaced by its label |
| countRealisedDocumentWords | an inline synthetic Document, whole and split over a page break | 48 words, and 51 when split (adds the second section's label and contents entry) |
| write-sw cache | the approved subject's production build | `pageworks-<shortSha>-<first 8 hex of SHA-256 of the precache list>`, recorded as `pageworks-5370bef-33850aca` |

## Capability check

[probe-technical.mjs](probe-technical.mjs) is a draft probe, not an accepted harness; accepting any companion harness is
a freeze decision. Run against the approved subject (functions through `tsx`, the cache name against its production
build), every expectation held. The check ran on Node 22.23.5, not the Node 22.24.0 named in the row context; these are
pure computations, and execution records the actual runtime. Nothing here is a result. All Ledger dispositions remain
Pending.
