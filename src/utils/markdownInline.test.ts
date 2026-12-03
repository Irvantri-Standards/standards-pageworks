import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseSlideComparisonTable,
  parseStandaloneImageLine,
  tokenizeInlineMarkdown,
} from './markdownInline';

test('tokenizeInlineMarkdown parses bold, italic, inline code, xrefs, and footnotes', () => {
  const tokens = tokenizeInlineMarkdown(
    'Run `npm test` for **strict** *normative* checks in [Table 1](#tbl-sla)[^1] {#sec-1}.'
  );
  assert.deepEqual(tokens, [
    { kind: 'text', text: 'Run ' },
    { kind: 'code', text: 'npm test' },
    { kind: 'text', text: ' for ' },
    { kind: 'strong', text: 'strict' },
    { kind: 'text', text: ' ' },
    { kind: 'em', text: 'normative' },
    { kind: 'text', text: ' checks in ' },
    { kind: 'xref', label: 'Table 1', rawLabel: 'Table 1', targetId: 'tbl-sla', isPageRef: false },
    { kind: 'footnote', id: '1' },
    { kind: 'text', text: ' .' },
  ]);
});

test('tokenizeInlineMarkdown distinguishes [](#id) and [](#id "page") cross-references', () => {
  const tokens = tokenizeInlineMarkdown('See [](#tbl-sla) on page [](#tbl-sla "page").');
  assert.deepEqual(tokens, [
    { kind: 'text', text: 'See ' },
    { kind: 'xref', label: '[tbl-sla]', rawLabel: '', targetId: 'tbl-sla', isPageRef: false },
    { kind: 'text', text: ' on page ' },
    { kind: 'xref', label: '[tbl-sla]', rawLabel: '', targetId: 'tbl-sla', isPageRef: true },
    { kind: 'text', text: '.' },
  ]);
});

test('parseStandaloneImageLine allows local data images/paths and blocks remote or script URLs', () => {
  const localData = parseStandaloneImageLine(
    '![Architecture diagram](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=) {#fig-arch}'
  );
  assert.deepEqual(localData, {
    alt: 'Architecture diagram',
    src: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    isAllowedLocal: true,
  });

  const remote = parseStandaloneImageLine('![Remote logo](https://example.com/logo.png)');
  assert.equal(remote?.isAllowedLocal, false);

  const scriptUrl = parseStandaloneImageLine('![Bad](javascript:alert(1))');
  assert.equal(scriptUrl?.isAllowedLocal, false);
});

test('parseSlideComparisonTable supports 3+ columns with or without outer pipes and delimiters', () => {
  const parsed = parseSlideComparisonTable([
    'Control | Owner | SLA | Status',
    '--- | --- | --- | ---',
    'Sanctions | Legal | 5 days | Active',
    'Security | InfoSec | 12 days',
  ]);
  assert.deepEqual(parsed, {
    headers: ['Control', 'Owner', 'SLA', 'Status'],
    rows: [
      ['Sanctions', 'Legal', '5 days', 'Active'],
      ['Security', 'InfoSec', '12 days', '—'],
    ],
  });
});
