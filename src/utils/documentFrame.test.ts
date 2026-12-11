import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  A4_HEIGHT_PX,
  A4_WIDTH_PX,
  DOC_BODY_TEXT_HEX,
  DOC_PAGE_BACKGROUND_HEX,
  MAIN_BODY_HEIGHT_MM,
  MAIN_BODY_WIDTH_MM,
  REVIEW_WATERMARK_OPACITY,
  REVIEW_WATERMARK_TEXT_COLOR_HEX,
  getContentsRows,
  getCopyrightLine,
  getCoverMetaFields,
  getPageRole,
  getReviewWatermarkText,
  getRunningHeaderSectionName,
  getRunningSectionName,
  getStatusBannerText,
  getStatusTone,
  isReviewWatermarkEligibleStatus,
  resolveShowReviewWatermark,
  resolveShowRunningHeaderSection,
} from './documentFrame';
import type { DocumentCover, DocumentSection } from '../types/pageworks';

const sec = (over: Partial<DocumentSection>): DocumentSection => ({
  id: 'x',
  group: 'chapters',
  label: 'Scope and Purpose',
  type: 'prose',
  body: '',
  ...over,
});

test('A4 geometry matches the TPL-E01-06 master (E01 §5.2, B04 §5.1.2)', () => {
  assert.equal(MAIN_BODY_WIDTH_MM, 170);
  assert.equal(MAIN_BODY_HEIGHT_MM, 225);
  assert.ok(Math.abs(A4_WIDTH_PX - 793.7) < 0.1);
  assert.ok(Math.abs(A4_HEIGHT_PX - 1122.5) < 0.1);
});

test('cover and back page carry no running frame; every other page is a main page', () => {
  assert.equal(getPageRole(sec({ type: 'form' })), 'cover');
  assert.equal(getPageRole(sec({ type: 'backpage' })), 'back');
  for (const type of ['distribution', 'auto', 'prose', 'revisions'] as const) {
    assert.equal(getPageRole(sec({ type })), 'main');
  }
});

test('status tones follow the E02 §5.2.2 table', () => {
  assert.equal(getStatusTone('Planned'), 'informative');
  assert.equal(getStatusTone('Draft'), 'warning');
  assert.equal(getStatusTone('In Review'), 'informative');
  assert.equal(getStatusTone('Approved'), 'success');
  assert.equal(getStatusTone('Sync Required'), 'warning');
  assert.equal(getStatusTone('Deprecated'), 'danger');
});

test('E02 §5.3.2 banner is verbatim for non-Approved and absent for Approved', () => {
  assert.equal(
    getStatusBannerText('Draft', 'v0.2.0'),
    'Draft — v0.2.0 | Non-Binding Working Copy. Do not distribute as an Approved baseline.'
  );
  assert.equal(
    getStatusBannerText('Sync Required', ' v1.1.0 '),
    'Sync Required — v1.1.0 | Non-Binding Working Copy. Do not distribute as an Approved baseline.'
  );
  assert.equal(getStatusBannerText('Approved', 'v1.0.0'), null);
});

test('copyright year comes from an ISO issue date (A03 §5.6.1)', () => {
  assert.equal(getCopyrightLine('2026-11-28'), '© 2026 Irvantri Standards Pte. Ltd. All rights reserved.');
  assert.equal(getCopyrightLine('—'), '© Irvantri Standards Pte. Ltd. All rights reserved.');
});

test('running section name shows on chapter, appendix and history pages only', () => {
  assert.equal(getRunningSectionName(sec({})), 'Scope and Purpose');
  assert.equal(getRunningSectionName(sec({ group: 'back', label: 'Appendix A — Data' })), 'Appendix A — Data');
  assert.equal(getRunningSectionName(sec({ type: 'revisions', group: 'back', label: 'Revision History' })), 'Revision History');
  assert.equal(getRunningSectionName(sec({ group: 'front', label: 'Summary' })), null);
  assert.equal(getRunningSectionName(sec({ type: 'auto', group: 'front', label: 'Table of Contents' })), null);
});

test('running-header section option defaults to shown and only an explicit false hides it (#186)', () => {
  assert.equal(resolveShowRunningHeaderSection({}), true);
  assert.equal(resolveShowRunningHeaderSection(undefined), true);
  assert.equal(resolveShowRunningHeaderSection({ showRunningHeaderSection: true }), true);
  assert.equal(resolveShowRunningHeaderSection({ showRunningHeaderSection: false }), false);
  // Malformed imported values fall back to the pre-#186 always-on behaviour.
  assert.equal(
    resolveShowRunningHeaderSection({ showRunningHeaderSection: 'false' as unknown as boolean }),
    true
  );
});

test('running-header section name is unchanged when shown and omitted on every page when off (#186)', () => {
  const pages = [
    sec({}),
    sec({ group: 'back', label: 'Appendix A — Data' }),
    sec({ type: 'revisions', group: 'back', label: 'Revision History' }),
    sec({ group: 'front', label: 'Summary' }),
  ];
  for (const page of pages) {
    assert.equal(getRunningHeaderSectionName(page, true), getRunningSectionName(page));
    assert.equal(getRunningHeaderSectionName(page, false), null);
  }
});

test('review watermark is eligible on every status except Approved and Deprecated (E02 §5.3.3, §5.3.4)', () => {
  for (const status of ['Planned', 'Draft', 'In Review', 'Sync Required']) {
    assert.equal(isReviewWatermarkEligibleStatus(status), true);
  }
  assert.equal(isReviewWatermarkEligibleStatus('Approved'), false);
  assert.equal(isReviewWatermarkEligibleStatus('Deprecated'), false);
  // Trimmed, and an unknown/empty status is treated as non-Approved (still eligible).
  assert.equal(isReviewWatermarkEligibleStatus('  Approved  '), false);
  assert.equal(isReviewWatermarkEligibleStatus(''), true);
  assert.equal(isReviewWatermarkEligibleStatus(undefined), true);
});

test('review watermark option is explicit opt-in and is forced off for Approved/Deprecated (#185)', () => {
  // Unlike the running-header toggle, absence or `false` means off, not on.
  assert.equal(resolveShowReviewWatermark({}, 'Draft'), false);
  assert.equal(resolveShowReviewWatermark(undefined, 'Draft'), false);
  assert.equal(resolveShowReviewWatermark({ showReviewWatermark: false }, 'Draft'), false);
  assert.equal(resolveShowReviewWatermark({ showReviewWatermark: true }, 'Draft'), true);
  assert.equal(resolveShowReviewWatermark({ showReviewWatermark: true }, 'In Review'), true);

  // E02 §5.3.4: forced off at render even if the stored field is still true.
  assert.equal(resolveShowReviewWatermark({ showReviewWatermark: true }, 'Approved'), false);
  assert.equal(resolveShowReviewWatermark({ showReviewWatermark: true }, 'Deprecated'), false);

  // Malformed imported values are not the literal `true`, so they stay off.
  assert.equal(
    resolveShowReviewWatermark({ showReviewWatermark: 'true' as unknown as boolean }, 'Draft'),
    false
  );
});

test('review watermark text is the trimmed document status, defaulting to Draft (E02 §5.3.3)', () => {
  assert.equal(getReviewWatermarkText('Planned'), 'Planned');
  assert.equal(getReviewWatermarkText(' In Review '), 'In Review');
  assert.equal(getReviewWatermarkText(''), 'Draft');
  assert.equal(getReviewWatermarkText(undefined), 'Draft');
});

test('review watermark colour, opacity and page colours are the recorded implementation choice (E02 §5.3.3)', () => {
  assert.equal(REVIEW_WATERMARK_TEXT_COLOR_HEX, '#CBD5E1');
  assert.equal(REVIEW_WATERMARK_OPACITY, 0.12);
  assert.ok(REVIEW_WATERMARK_OPACITY >= 0.1 && REVIEW_WATERMARK_OPACITY <= 0.15);
  assert.equal(DOC_PAGE_BACKGROUND_HEX, '#FFFFFF');
  assert.equal(DOC_BODY_TEXT_HEX, '#0F172A');
});

test('cover panel lists the six master fields in order, with blanks shown as a dash', () => {
  const cover = {
    'cov-title': 'T',
    'cov-subtitle': '',
    'cov-id': 'REF-001',
    'cov-version': 'v1.0.0',
    'cov-status': 'Approved',
    'cov-category': 'Reference',
    'cov-date': '2026-11-28',
    'cov-next-review': '',
    'cov-owner': 'Hary Irfantri',
    'cov-approver': '',
    'cov-classification': 'Internal',
    'cov-waiver': false,
  } satisfies DocumentCover;
  assert.deepEqual(
    getCoverMetaFields(cover).map((f) => [f.label, f.value, f.mono]),
    [
      ['Identifier', 'REF-001', true],
      ['Version', 'v1.0.0', true],
      ['Status', 'Approved', false],
      ['Issue date', '2026-11-28', true],
      ['Owner', 'Hary Irfantri', false],
      ['Approver', '—', false],
    ]
  );
});

test('document paper colours stay equal to the AST-D01-02 light tier', () => {
  const root = path.resolve(import.meta.dirname, '..');
  const tokens = fs.readFileSync(path.join(root, 'styles/irvantri-tokens.css'), 'utf8');
  const indexCss = fs.readFileSync(path.join(root, 'index.css'), 'utf8');
  const block = (css: string, selector: string) => {
    const start = css.indexOf(`${selector} {`);
    assert.ok(start >= 0, `${selector} block not found`);
    return css.slice(start, css.indexOf('}', start));
  };
  const colours = (css: string) =>
    Object.fromEntries([...css.matchAll(/(--is-color-[a-z-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const light = colours(block(tokens, ':root'));
  const paper = colours(block(indexCss, '.pw-doc-page'));
  assert.ok(Object.keys(paper).length >= 30);
  assert.deepEqual(paper, light);
});

test('Table of Contents lists chapters with numbered H2 sections, appendices and history (E05 §5.8.2)', () => {
  const rows = getContentsRows([
    sec({ id: 'cover', group: 'front', type: 'form', label: 'Cover' }),
    sec({ id: 'opening', group: 'front', label: 'Opening', body: '## Not listed' }),
    sec({ id: 'ch1', num: '1', label: 'Purpose', body: '## Scope {#sec-scope}\n```md\n## In code\n```\n### Deeper\n## Terms' }),
    sec({ id: 'appA', group: 'back', label: 'Appendix A — Syntax', body: '## Callouts' }),
    sec({ id: 'gloss', group: 'back', label: 'Glossary', body: '## Unnumbered' }),
    sec({ id: 'history', group: 'back', type: 'revisions', label: 'Revision History' }),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.level, r.number, r.title]),
    [
      [1, '1', 'Purpose'],
      [2, '1.1', 'Scope'],
      [2, '1.2', 'Terms'],
      [1, '', 'Appendix A — Syntax'],
      [2, 'A.1', 'Callouts'],
      [1, '', 'Glossary'],
      [1, '', 'Revision History'],
    ]
  );
  assert.deepEqual(
    rows.filter((r) => r.sectionId === 'ch1' && r.level === 2).map((r) => r.line),
    [0, 5]
  );
});
