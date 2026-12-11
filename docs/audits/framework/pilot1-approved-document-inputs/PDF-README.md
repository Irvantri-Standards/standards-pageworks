# Pilot 1 PDF inputs

This batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) binds 21 PDF rows to exact
inputs, using approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` and the Owner's measuring decision on #200
(`pdf-lib` for boxes, metadata, `/Lang` and outlines, plus a PDF text extractor, in a Node script against PDFs the subject
produces). It pins two fixtures: [approved-deck.pageworks.json](approved-deck.pageworks.json), a clean synthetic Approved
Deck (v1.0.0, three slides, clean preflight), and the [recipe](pdf-inputs.json).

| Rows | Count | Input |
| --- | --- | --- |
| `X02-digital/geometry`, `isolation` | 2 | Printed digital PDF of the Approved Document, 10 pages |
| `X03-deck/geometry`, `order`, `isolation` | 3 | Printed PDF of the Approved Deck, 3 slides |
| `X04-press-box/media`, `trim`, `bleed`, `crop` | 4 | Printed and finished Press PDF |
| `X04-finish/{a4,press,deck}-{metadata,language,outlines}` | 9 | A browser-saved PDF finished through `#btn-finish-pdf` or `#btn-finish-deck-pdf` |
| `X04-finish/{a4,press,deck}-invalid` | 3 | A text file named `malformed.pdf` |

## Capability check

[probe-pdf.cjs](probe-pdf.cjs) and [measure-crop.py](measure-crop.py) are draft tools, not an accepted harness; accepting
any companion harness is a freeze decision. Against the approved subject's build in Chromium 156.0.8078.79, with `pdf-lib`
1.17.1 and `pdftotext`/`pdftoppm` 24.02.0 in a container on Node 22.23.5 (rows name Node 22.24.0):

- The digital PDF has 10 pages, each 209.89 × 297.01 mm. The deck PDF has 3 pages, each 254 × 142.83 mm (16:9), and the
  extracted headlines appear in slide order.
- Under print media every `.pw-print-shell` child except `#print-export-root` has `display: none`, the root is a direct
  child, and no control label appears in the extracted text.
- The finished Press PDF has MediaBox 230.04 × 317.16 mm, TrimBox 210 × 297 mm at 10 mm and BleedBox 216 × 303 mm at 7 mm on
  every page. The MediaBox is 0.04 and 0.16 mm off 230 × 317 mm, so the Owner sets the press tolerance at freeze. The crop
  marks sit on the trim lines at 10 mm from each edge.
- Finish writes the title, author, subject and keywords expected from the fixture, `/Lang` `en-US`, and one outline entry per
  section (Document) or slide (Deck) at the right page. A malformed file shows "Could not read that PDF file." and no
  download starts.

Execution re-observes this; nothing here is a result. All Ledger dispositions remain Pending.
