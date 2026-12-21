import test from 'node:test';
import assert from 'node:assert/strict';
import { readLegacyFilledCopy } from './legacyFilledCopy';

const NOW = '2026-12-21T00:00:00.000Z';
const page = (id: string, state: unknown) =>
  `<!doctype html><title>Template</title><body><p>Interface text</p>` +
  `<script type="application/json" id="${id}">${
    typeof state === 'string' ? state : JSON.stringify(state).replace(/</g, '\\u003c')
  }</script><script>const x = 1;</script></body>`;
const read = (html: string) => readLegacyFilledCopy(html, 'IMP-001', NOW);
const item = (html: string) => {
  const result = read(html);
  assert.ok(result && 'item' in result, JSON.stringify(result));
  return result;
};

const documentState = {
  v: 1,
  fields: {
    'f-title': 'Supplier <Rules>',
    'f-subtitle': 'Sub',
    'f-category': 'Policy',
    'f-identifier': 'ZZ-999',
    'f-version': 'v3.4.5',
    'f-status': 'Approved',
    'f-date': '2026-11-28',
    'f-owner': 'Owner A',
    'f-approver': 'Approver B',
    'f-superseded': '',
    'f-waiver': 'REC-A04-001',
    'f-waiver-expiry': '2027-01-01',
    'f-body':
      'Preamble.\n\n# Scope\n\nText.\n\n```\n# not a heading\n```\n\n![Flow](flow.svg "Flow")\n\n# Terms {#terms}\n\nMore.\n',
    'f-distribution': 'Ann | Owner | Ops\nBo | Reviewer | Legal',
    'f-history':
      '| Version | Date | Type | Summary of Changes | Approver |\n| :--- | :--- | :--- | :--- | :--- |\n| v3.4.5 | 2026-11-28 | Errata | Fixed a \\| pipe. | Ann |',
  },
  options: {
    'o-twosided': true,
    'o-watermark': false,
    'o-section': false,
    'o-lot': true,
    'o-lof': false,
    'o-back': false,
  },
  images: {
    'flow.svg': { type: 'image/svg+xml', data: 'data:image/svg+xml;base64,PHN2Zy8+' },
    __proto__x: { data: 'javascript:alert(1)' },
  },
};

test('a TPL-E01-06 Filled Copy restores the cover, chapters, tables, images and options', () => {
  const { item: doc, notes } = item(page('filled-state', documentState));
  assert.equal(doc.mode, 'Formal Document');
  assert.equal(doc.title, 'Supplier <Rules>');
  assert.equal(doc.code, 'ZZ-999');
  assert.equal(doc.status, 'Approved');
  const draft = doc.draft!;
  assert.deepEqual(
    [draft.cover['cov-version'], draft.cover['cov-date'], draft.cover['cov-owner'], draft.cover['cov-approver']],
    ['v3.4.5', '2026-11-28', 'Owner A', 'Approver B'],
  );
  assert.equal(draft.cover['cov-subtitle'], 'Sub');
  assert.equal(draft.cover['cov-waiver'], true);
  assert.equal(draft.cover['cov-waiver-id'], 'REC-A04-001');
  assert.equal(draft.cover['cov-waiver-expiry'], '2027-01-01');
  assert.equal(draft.cover['cov-next-review'], '', 'sample defaults must not leak in');
  const chapters = draft.sections.filter((s) => s.group === 'chapters');
  assert.deepEqual(
    chapters.map((s) => s.label),
    ['Introduction', 'Scope', 'Terms {#terms}'],
  );
  assert.match(chapters[1].body, /# not a heading/);
  assert.match(chapters[1].body, /!\[Flow\]\(asset:flow\.svg "Flow"\)/);
  assert.deepEqual(Object.keys(draft.assets ?? {}), ['flow.svg']);
  assert.deepEqual(draft.distributionRows[1], { name: 'Bo', role: 'Reviewer', org: 'Legal' });
  assert.deepEqual(draft.revisionRows, [
    { version: 'v3.4.5', date: '2026-11-28', type: 'Errata', summary: 'Fixed a | pipe.', approver: 'Ann' },
  ]);
  assert.equal(draft.showRunningHeaderSection, false);
  assert.equal(draft.contentsSettings?.includeLot, true);
  assert.equal(draft.contentsSettings?.includeTof, false);
  assert.equal(draft.backpageSettings?.includeInPdf, false);
  assert.match(notes.join(' '), /two-sided/i);
});

test('a TPL-E01-03 Filled Copy restores the cover', () => {
  const { item: doc, notes } = item(
    page('saved', {
      status: 'Deprecated',
      watermark: false,
      waiver: false,
      zoom: 'page',
      values: {
        title: 'Parity Cover',
        identifier: 'PAR-001',
        version: 'v1.2.0',
        issueDate: '2026-10-01',
        owner: 'Ann',
        approver: 'Bo',
        category: 'Report',
        subtitle: 'S',
        year: '2025',
        supersededBy: 'PAR-002',
      },
    }),
  );
  assert.equal(doc.code, 'PAR-001');
  assert.equal(doc.draft!.cover['cov-title'], 'Parity Cover');
  assert.equal(doc.draft!.cover['cov-status'], 'Deprecated');
  assert.equal(doc.draft!.cover['cov-date'], '2026-10-01');
  assert.match(notes.join(' '), /PAR-002/);
  assert.match(notes.join(' '), /2025/);
});

test('a TPL-E04-02 Filled Copy restores a deck', () => {
  const { item: deck, notes } = item(
    page('saved', {
      theme: 'light',
      meta: { title: 'Deck', subtitle: 'Why', status: 'Draft', version: 'v0.2.0', date: '2026-11-29', owner: 'Ann', category: 'Briefing' },
      slides: [
        { layout: 'cover' },
        { layout: 'content', eyebrow: 'Ctx', heading: 'H1', lead: 'Lead.', bullets: ['a', 'b'] },
        { layout: 'two-col', heading: 'Cmp', leftTitle: 'L', leftBullets: ['l1'], rightTitle: 'R', rightBullets: ['r1'] },
        { layout: 'metrics', heading: 'M', metrics: [{ val: '9', lbl: 'Nine', note: 'n' }], takeaway: 'So.' },
        { layout: 'table', heading: 'T', tableText: 'A | B\n1 | 2' },
        { layout: 'section', heading: 'Sec', lead: 'Next.' },
        { layout: 'closing', heading: 'Thanks', lead: 'Bye.', contact: 'team' },
      ],
    }),
  );
  assert.equal(deck.mode, '16:9 Presentation');
  const slides = deck.presentation!.slides;
  assert.deepEqual(
    slides.map((s) => s.layout),
    ['Title Cover', 'Executive Summary', 'Two-Column Split', 'Metric Grid', 'Comparison Table', 'Executive Summary', 'Closing Sign-off'],
  );
  assert.equal(slides[0].title, 'Deck');
  assert.equal(slides[0].body, 'Why');
  assert.equal(slides[1].body, 'Lead.\n- a\n- b');
  assert.equal(slides[1].footerNote, 'Ctx');
  assert.equal(slides[2].body, 'L\n- l1\nR\n- r1');
  assert.equal(slides[3].body, '9 | Nine | n');
  assert.equal(slides[3].speakerNotes, 'So.');
  assert.equal(slides[4].body, 'A | B\n1 | 2');
  assert.equal(slides[6].body, 'Bye.\nteam');
  assert.match(notes.join(' '), /speaker notes/i);
});

test('unreadable legacy files are refused and other pages are left alone', () => {
  for (const html of [
    page('filled-state', ''),
    page('filled-state', 'null'),
    page('filled-state', '{not json'),
    page('filled-state', { v: 1 }),
    page('saved', 'null'),
    page('saved', { other: true }),
    page('saved', { meta: {}, slides: [] }),
    page('saved', { meta: {}, slides: [{ layout: 'hologram' }] }),
  ]) {
    const result = read(html);
    assert.ok(result && 'error' in result, html);
  }
  assert.equal(read('<html><body><h1>Plain page</h1></body></html>'), null);
});
