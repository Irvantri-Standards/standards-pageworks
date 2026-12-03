# Standards Pageworks E2E Fixture Document

## 1. Purpose {#sec-purpose}

This fixture validates Markdown import, auto-numbered cross-references (`[](#sec-matrix)` and `[](#tbl-matrix)`), and wide `{landscape}` tables under `E05 §5.4.8` and `E05 §5.7.2`.

## 2. Verification Matrix {#sec-matrix}

See `[](#sec-purpose)` for context and `[](#tbl-matrix)` for the rotated A4 verification matrix.

Table: Verification Matrix Across Environments {landscape} {#tbl-matrix}

| Gate | Scope | Standard | Runner | Viewport | Format | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TypeScript | Strict check | A04 | tsc | N/A | Source | Pass |
| Unit Tests | Pure utils | A04 | node:test | N/A | Logic | Pass |
| Static Gate | Focus & Icons | D04 | check-static | N/A | TSX | Pass |
| Print PDF | Scoped A4 | E05 | Chromium | 210x297mm | PDF | Pass |
