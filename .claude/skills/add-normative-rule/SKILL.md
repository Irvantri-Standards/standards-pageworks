---
name: add-normative-rule
description: >-
  Implement a new Standards Design normative authoring feature or preflight rule
  (E01, E02, E04, E05, C02, C04, B05) in Standards Pageworks using pure src/utils/
  modules, node:test unit tests, preflight quick-fixes, preview/print parity, and
  shared fixtures.
---

# Add Normative Rule or Authoring Feature

Use this workflow when implementing a controlled Standards Design capability (e.g., `E05 §5.6.4` SVG diagram validation, `E05` layout/table/reference rules, `E04` slide rules, or `C02`/`C04` metadata rules).

## 1. Confirm Normative Spec First

- Verify the exact clause requirements in `haryirfantri/irvantri-standards` (`Standards Design/01_Standards/`) and `PRD.md` / `ROADMAP.md`.
- Never invent visual tokens or alternate standards; reference the governing standard code and clause (e.g., `E05 §5.6.4`, `B05 §5.2.1`) in preflight messages and code comments.

## 2. Design Pure Logic in `src/utils/` (TDD)

Keep parsing, sanitization, validation, and auto-fix transformations completely decoupled from React components:
1. Create or extend a pure module in `src/utils/` (e.g., `figures.ts`, `crossReferences.ts`, `markdownTable.ts`, `preflight.ts`).
2. Write behavior-first unit tests in `src/utils/<module>.test.ts` using `node:test` and `node:assert/strict` covering:
   - Normative pass cases
   - Blocking vs warning violation cases (including press-only vs digital-only gating)
   - Malformed / untrusted input sanitization (e.g., inline `<script>`, `javascript:` URLs, external hotlinks)
   - Quick-fix idempotency
3. Run `npm test` and confirm the new tests fail before implementation and pass after.

## 3. Wire Preflight, Preview & Print Parity

1. Register the rule in `runDocumentPreflight()` or `runPresentationPreflight()` (`src/utils/preflight.ts`) with:
   - Clear severity (`error` blocks Digital/Press export; `warning` informs)
   - Exact governing clause citation
   - Optional deterministic inline quick-fix handler where safe
2. Ensure **live preview** (`A4MarkdownRenderer.tsx` / `A4SheetContent.tsx` or `SlideSheetBody.tsx`) and **scoped print output** (`ExportDialog.tsx` / `PresentationExportDialog.tsx` inside `#print-export-root`) render identically.
3. Preserve all UI chrome rules: Heroicons v2.0 via `src/components/Icons.tsx`, a visible solid focus ring on every focusable element, and no `window.alert`/`confirm`.

## 4. Update Fixtures, Docs & Verify

1. Add or update reusable test inputs in `tests/fixtures/` when helpful for unit and Playwright E2E tests.
2. Mark the milestone item in `ROADMAP.md` when complete. A new `src/utils/*.test.ts` suite needs no doc update: `AGENTS.md` and `ARCHITECTURE.md` do not list test files.
3. Run the full verification gate:
   ```bash
   npm run check
   ```
4. Push to a feature branch, open a PR, and verify **CI** + **Browser E2E verification** pass before merging.
