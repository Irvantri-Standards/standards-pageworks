import test from 'node:test';
import assert from 'node:assert/strict';
import { parseMarkdownTableLines } from './markdownTable';

test('parseMarkdownTableLines extracts headers, alignments, and multi-column rows', () => {
  const parsed = parseMarkdownTableLines([
    '| Control | Owner | Target SLA |',
    '| :--- | :---: | ---: |',
    '| Sanctions | Legal | 5 days |',
    '| Security | InfoSec | 12 days |',
  ]);

  assert.deepEqual(parsed, {
    headers: ['Control', 'Owner', 'Target SLA'],
    alignments: ['left', 'center', 'right'],
    rows: [
      ['Sanctions', 'Legal', '5 days'],
      ['Security', 'InfoSec', '12 days'],
    ],
  });
});

test('parseMarkdownTableLines normalizes ragged rows to uniform column count', () => {
  const parsed = parseMarkdownTableLines([
    '| Tier | SLA | Notes |',
    '| --- | ---: | --- |',
    '| Standard | 5d |',
    '| Critical | 12d | Dual sign-off |',
  ]);

  assert.deepEqual(parsed, {
    headers: ['Tier', 'SLA', 'Notes'],
    alignments: ['left', 'right', 'left'],
    rows: [
      ['Standard', '5d', ''],
      ['Critical', '12d', 'Dual sign-off'],
    ],
  });
});

test('parseMarkdownTableLines handles tables without a delimiter row and empty input', () => {
  assert.equal(parseMarkdownTableLines([]), null);

  const noDelim = parseMarkdownTableLines([
    '| Key | Value |',
    '| Scope | Global |',
  ]);
  assert.deepEqual(noDelim, {
    headers: ['Key', 'Value'],
    alignments: ['left', 'left'],
    rows: [['Scope', 'Global']],
  });
});
