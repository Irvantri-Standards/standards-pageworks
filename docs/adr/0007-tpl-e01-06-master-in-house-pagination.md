# 0007. Formal Document Output Follows the TPL-E01-06 Master; In-House Pagination

- **Status:** Accepted
- **Date:** 2026-12-03
- **Decision:** The formal document output (cover, running header and footer, back page, status marking, body styles) matches the retired `TPL-E01-06` Formal Document Master HTML, which the Owner named as the target. Pages render at true A4 size in `mm` through one `A4PageFrame` shared by the preview, the Workspace rail and the print export. Flowing pagination across pages is built in-house in `src/utils/` (Owner's choice over adopting Paged.js).
- **Rationale:** The master already conforms to `E01`, `E02` and `B04`, and Pageworks was out of line on `E01 §5.1.1`, `§5.2.2` and `E02 §5.3.1`. Rendering in `mm` removes the old `595 px` preview vs `210 mm` print mismatch. An in-house paginator keeps React rendering, the `500 kB` chunk budget and `node:test` coverage.
- **Consequence:** The paper colours are a copy of the `AST-D01-02` `:root` tier inside `.pw-doc-page`, `.slide-sheet`, and `.pw-launchpad-paper`, guarded by a drift test in `documentFrame.test.ts`, so dark and Irvantri UI themes never tint document or slide output.
