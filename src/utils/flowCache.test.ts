import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  PresentationDraft,
  RevisionRow,
  SlideItem,
} from '../types/pageworks';
import { buildCrossReferenceIndex } from './crossReferences';
import {
  computeCoverFingerprint,
  computeFootnoteDefsFingerprint,
  computeSheetFingerprint,
  computeSlideFingerprint,
} from './flowCache';
import { extractFootnoteDefinitions } from './footnotes';
import { expandSectionsToA4Pages } from './markdownTable';

function makeSection(id: string, num: string, label: string, body: string): DocumentSection {
  return { id, group: 'chapters', num, label, type: 'prose', body };
}

function makeDoc(sections: DocumentSection[]) {
  const basePages = expandSectionsToA4Pages(sections);
  const xrefIndex = buildCrossReferenceIndex({ sections, expandedPages: basePages });
  const footnoteDefsById = extractFootnoteDefinitions(sections);
  return { basePages, xrefIndex, footnoteDefsById };
}

function fingerprintAll(
  sections: DocumentSection[],
  opts: {
    distributionRows?: DistributionRow[];
    revisionRows?: RevisionRow[];
    footnoteHeightById?: Map<string, number>;
    footnoteRuleOverheadMm?: number;
    assets?: FigureAssetMap;
    fontGeneration?: number;
    globalWidthPx?: number;
  } = {}
): Map<string, string> {
  const { basePages, xrefIndex, footnoteDefsById } = makeDoc(sections);
  const out = new Map<string, string>();
  for (const page of basePages) {
    out.set(
      page.flowKey,
      computeSheetFingerprint({
        page,
        sections,
        basePages,
        distributionRows: opts.distributionRows ?? [],
        revisionRows: opts.revisionRows ?? [],
        xrefIndex,
        footnoteDefsById,
        footnoteHeightById: opts.footnoteHeightById ?? new Map(),
        footnoteRuleOverheadMm: opts.footnoteRuleOverheadMm ?? 0,
        assets: opts.assets,
        fontGeneration: opts.fontGeneration ?? 0,
        globalWidthPx: opts.globalWidthPx ?? 642,
      })
    );
  }
  return out;
}

test('regression guard: editing one section leaves all unrelated sheets clean (0 clean-sheet re-measurements)', () => {
  const initialSections = Array.from({ length: 10 }, (_, idx) =>
    makeSection(`sec-${idx + 1}`, String(idx + 1), `Chapter ${idx + 1}`, `Paragraph text for chapter ${idx + 1}.`)
  );
  const before = fingerprintAll(initialSections);

  // Edit only chapter 5
  const editedSections = initialSections.map((sec, idx) =>
    idx === 4 ? { ...sec, body: `${sec.body}\n\nAdded paragraph in chapter 5.` } : sec
  );
  const after = fingerprintAll(editedSections);

  const dirtyKeys: string[] = [];
  for (const [key, fp] of after.entries()) {
    if (before.get(key) !== fp) dirtyKeys.push(key);
  }
  assert.deepEqual(dirtyKeys, ['sec-5#0']);
});

test('editing a footnote definition invalidates only sheets referencing that footnote ID', () => {
  const initialSections = [
    makeSection('sec-1', '1', 'Intro', 'This sentence references footnote one[^fn1].'),
    makeSection('sec-2', '2', 'Middle', 'This chapter references no footnotes at all.'),
    makeSection('sec-3', '3', 'Notes', 'Notes chapter.\n\n[^fn1]: Original footnote text.'),
  ];
  const fnHeightsBefore = new Map([['fn1', 8.5]]);
  const before = fingerprintAll(initialSections, {
    footnoteHeightById: fnHeightsBefore,
    footnoteRuleOverheadMm: 4,
  });

  // Update footnote definition text and measured height in sec-3
  const editedSections = initialSections.map((sec) =>
    sec.id === 'sec-3'
      ? { ...sec, body: 'Notes chapter.\n\n[^fn1]: Much longer revised footnote text wrapping two lines.' }
      : sec
  );
  const fnHeightsAfter = new Map([['fn1', 14.2]]);
  const after = fingerprintAll(editedSections, {
    footnoteHeightById: fnHeightsAfter,
    footnoteRuleOverheadMm: 4,
  });

  assert.notEqual(before.get('sec-1#0'), after.get('sec-1#0'), 'sheet referencing [^fn1] must invalidate');
  assert.equal(before.get('sec-2#0'), after.get('sec-2#0'), 'unrelated sheet must remain clean');
  assert.notEqual(before.get('sec-3#0'), after.get('sec-3#0'), 'edited sheet must invalidate');
});

test('changing a cross-reference target invalidates sheets referencing that target or with changed slice counters', () => {
  const initialSections = [
    makeSection('sec-1', '1', 'Targets', '## Overview {#sec-overview}\n\nBody text.'),
    makeSection('sec-2', '2', 'Consumer', 'See [Overview](#sec-overview) for details.'),
    makeSection('sec-3', '3', 'Independent', 'No cross-references here.'),
  ];
  const before = fingerprintAll(initialSections);

  // Add a heading before {#sec-overview} in sec-1 so its resolved section number label changes (1.1 -> 1.2)
  const editedSections = initialSections.map((sec) =>
    sec.id === 'sec-1'
      ? { ...sec, body: '## Preamble\n\nIntro.\n\n## Overview {#sec-overview}\n\nBody text.' }
      : sec
  );
  const after = fingerprintAll(editedSections);

  assert.notEqual(before.get('sec-1#0'), after.get('sec-1#0'), 'edited target sheet must invalidate');
  assert.notEqual(before.get('sec-2#0'), after.get('sec-2#0'), 'sheet referencing changed target must invalidate');
  assert.equal(before.get('sec-3#0'), after.get('sec-3#0'), 'independent sheet must remain clean');
});

test('font load generation and global width changes invalidate all sheets, footnotes, and cover', () => {
  const sections = [
    makeSection('sec-1', '1', 'Chapter 1', 'Body with footnote[^a].\n\n[^a]: Footnote A.'),
    makeSection('sec-2', '2', 'Chapter 2', 'Body without footnotes.'),
  ];
  const base = fingerprintAll(sections, { fontGeneration: 0, globalWidthPx: 642 });
  const afterFont = fingerprintAll(sections, { fontGeneration: 1, globalWidthPx: 642 });
  const afterWidth = fingerprintAll(sections, { fontGeneration: 0, globalWidthPx: 700 });

  for (const key of base.keys()) {
    assert.notEqual(base.get(key), afterFont.get(key), `font load must invalidate ${key}`);
    assert.notEqual(base.get(key), afterWidth.get(key), `width change must invalidate ${key}`);
  }

  const { xrefIndex, footnoteDefsById } = makeDoc(sections);
  const fnBase = computeFootnoteDefsFingerprint(footnoteDefsById, xrefIndex, 0, 642);
  assert.notEqual(fnBase, computeFootnoteDefsFingerprint(footnoteDefsById, xrefIndex, 1, 642));
  assert.notEqual(fnBase, computeFootnoteDefsFingerprint(footnoteDefsById, xrefIndex, 0, 700));

  const cover = { 'cov-title': 'Doc' } as DocumentCover;
  const covBase = computeCoverFingerprint('cover-1', cover, 0, 642);
  assert.notEqual(covBase, computeCoverFingerprint('cover-1', cover, 1, 642));
  assert.notEqual(covBase, computeCoverFingerprint('cover-1', cover, 0, 700));
});

test('slide fingerprint invalidates only edited slides on single-slide edit, and all slides on totalSlides/footer/font change', () => {
  const slides: SlideItem[] = Array.from({ length: 5 }, (_, idx) => ({
    id: `slide-${idx + 1}`,
    num: idx + 1,
    layout: 'Executive Summary',
    title: `Slide ${idx + 1}`,
    body: `- Bullet for slide ${idx + 1}`,
    speakerNotes: '',
  }));
  const deckMeta: Pick<PresentationDraft, 'code' | 'version' | 'owner' | 'date' | 'status'> = {
    code: 'STD-001',
    version: '1.0',
    owner: 'Standards Team',
    date: '2026-12-14',
    status: 'Draft',
  };

  const before = slides.map((s) => computeSlideFingerprint(s, deckMeta, slides.length, 0));

  // Edit only slide 3
  const editedSlides = slides.map((s, idx) =>
    idx === 2 ? { ...s, body: `${s.body}\n- Second bullet` } : s
  );
  const afterEdit = editedSlides.map((s) => computeSlideFingerprint(s, deckMeta, editedSlides.length, 0));

  const dirtySlideIds = editedSlides
    .filter((_, idx) => before[idx] !== afterEdit[idx])
    .map((s) => s.id);
  assert.deepEqual(dirtySlideIds, ['slide-3']);

  // Changing totalSlides, deck footer metadata, or fontGeneration invalidates all slides
  const afterCountChange = slides.map((s) => computeSlideFingerprint(s, deckMeta, slides.length + 1, 0));
  const afterOwnerChange = slides.map((s) =>
    computeSlideFingerprint(s, { ...deckMeta, owner: 'New Owner' }, slides.length, 0)
  );
  const afterFontLoad = slides.map((s) => computeSlideFingerprint(s, deckMeta, slides.length, 1));

  for (let i = 0; i < slides.length; i += 1) {
    assert.notEqual(before[i], afterCountChange[i]);
    assert.notEqual(before[i], afterOwnerChange[i]);
    assert.notEqual(before[i], afterFontLoad[i]);
  }
});
