import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, PDFName } from 'pdf-lib';
import {
  buildDraftExportPayload,
  buildFormalDocumentMarkdown,
  getDynamicPageCss,
  getPrintableSections,
  sanitizeFilenamePart,
  triggerScopedPrint,
} from './exportFiles';
import { finishPdfBytes } from './pdfFinish';
import {
  createSampleFormalDocument,
  createSamplePresentation,
} from './storage';
import { parseImportedFiles } from './workspaceImport';
import { resolveShowRunningHeaderSection } from './documentFrame';

function makeMockFile(name: string, content: string): File {
  return {
    name,
    text: async () => content,
  } as unknown as File;
}

test('sanitizeFilenamePart produces safe cross-platform filename stems', () => {
  assert.equal(sanitizeFilenamePart('IS-STD-001', 'doc'), 'is-std-001');
  assert.equal(sanitizeFilenamePart('IS/STD 001 (Final)', 'doc'), 'is-std-001-final');
  assert.equal(sanitizeFilenamePart('   ', 'fallback'), 'fallback');
});

test('getPrintableSections filters out sections disabled via draft/backpage flags', () => {
  const sample = createSampleFormalDocument('2026-12-01T00:00:00.000Z');
  const sections = sample.draft!.sections;
  const printable = getPrintableSections(sections, {
    distIncludePdf: false,
    backpageIncludePdf: false,
  });
  assert.equal(printable.length, sections.length - 2);
  assert.equal(printable.some((s) => s.id === 'dist'), false);
  assert.equal(printable.some((s) => s.id === 'backpage'), false);
});

test('buildFormalDocumentMarkdown exports metadata, chapters, and skips excluded sections', () => {
  const sample = createSampleFormalDocument('2026-12-01T00:00:00.000Z');
  const draft = sample.draft!;
  const md = buildFormalDocumentMarkdown({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    backpageSettings: draft.backpageSettings,
    distIncludePdf: false,
  });

  assert.match(md, /^# Authoring Governance Guide/m);
  assert.match(md, /\| Identifier \| IS-STD-001 \|/);
  assert.match(md, /\| Issue date \| 2026-11-30 \|/);
  assert.match(md, /\| Next review \| 2027-11-30 \|/);
  assert.match(md, /\| Version \| Date \| Type \| Summary of changes \| Approver \|/);
  assert.match(md, /## 1\. Scope and Purpose/);
  assert.doesNotMatch(md, /## Distribution List/);
});

test('getDynamicPageCss returns exact page size rules for A4, Press A4, and 16:9 deck', () => {
  assert.equal(getDynamicPageCss('doc'), '@page { size: A4 portrait; margin: 0; }');
  assert.equal(getDynamicPageCss('doc-press'), '@page { size: 230mm 317mm; margin: 0; }');
  assert.equal(getDynamicPageCss('deck'), '@page { size: 960px 540px; margin: 0; }');
});

test('parseImportedFiles restores exported single 16:9 Presentation JSON with all slides intact', async () => {
  const sampleDeck = createSamplePresentation('2026-12-01T00:00:00.000Z');
  const exportedJson = JSON.stringify(sampleDeck.presentation, null, 2);
  const imported = await parseImportedFiles(
    [makeMockFile('dck-004.pageworks.json', exportedJson)],
    0
  );

  assert.equal(imported.length, 1);
  assert.equal(imported[0].mode, '16:9 Presentation');
  assert.equal(imported[0].code, 'DCK-004');
  assert.equal(imported[0].title, sampleDeck.title);
  assert.equal(imported[0].status, sampleDeck.status);
  assert.ok(imported[0].presentation);
  assert.equal(imported[0].presentation!.slides.length, sampleDeck.presentation!.slides.length);
  assert.equal(imported[0].draft, undefined);
});

test('parseImportedFiles restores exported single Formal Document JSON and workspace bundles', async () => {
  const sampleDoc = createSampleFormalDocument('2026-12-01T00:00:00.000Z');
  const sampleDeck = createSamplePresentation('2026-12-01T00:00:00.000Z');

  const singleDocImport = await parseImportedFiles(
    [makeMockFile('is-std-001.pageworks.json', JSON.stringify(sampleDoc.draft))],
    0
  );
  assert.equal(singleDocImport.length, 1);
  assert.equal(singleDocImport[0].mode, 'Formal Document');
  assert.equal(singleDocImport[0].code, 'IS-STD-001');
  assert.equal(singleDocImport[0].draft?.sections.length, sampleDoc.draft?.sections.length);

  const bundleImport = await parseImportedFiles(
    [
      makeMockFile(
        'pageworks-workspace-2026-12-01.json',
        JSON.stringify({ exportedAt: '2026-12-01T00:00:00.000Z', items: [sampleDoc, sampleDeck] })
      ),
    ],
    0
  );
  assert.equal(bundleImport.length, 2);
  assert.equal(bundleImport[0].mode, 'Formal Document');
  assert.equal(bundleImport[1].mode, '16:9 Presentation');
  assert.equal(bundleImport[1].presentation?.slides.length, sampleDeck.presentation?.slides.length);
});

test('finishPdfBytes injects ISO 32000-1 title, author, language, and clickable bookmarks', async () => {
  const rawPdf = await PDFDocument.create();
  rawPdf.addPage([595, 842]);
  rawPdf.addPage([595, 842]);
  const rawBytes = await rawPdf.save();

  const finishedBytes = await finishPdfBytes(rawBytes, {
    title: 'IS-STD-001 · Authoring Governance Guide',
    author: 'Hary Irfantri',
    subject: 'Controlled Standard v1.0.0',
    language: 'en-US',
    bookmarks: [
      { title: 'Cover', pageNumber: 1 },
      { title: '1. Purpose & Scope', pageNumber: 2 },
    ],
  });

  const reloaded = await PDFDocument.load(finishedBytes);
  assert.equal(reloaded.getTitle(), 'IS-STD-001 · Authoring Governance Guide');
  assert.equal(reloaded.getAuthor(), 'Hary Irfantri');
  assert.equal(reloaded.getSubject(), 'Controlled Standard v1.0.0');
  assert.equal(reloaded.getCreator(), 'Standards Pageworks');
  assert.ok(reloaded.catalog.get(PDFName.of('Lang')));
  assert.ok(reloaded.catalog.get(PDFName.of('Outlines')));
});

test('triggerScopedPrint retains print class and style until afterprint fires, then cleans up', () => {
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');

  const classes = new Set<string>();
  const elementsById = new Map<string, { id: string; textContent: string; remove: () => void }>();
  const afterprintListeners = new Set<() => void>();
  const mediaListeners = new Set<(event: { matches: boolean }) => void>();
  const rafQueue: Array<() => void> = [];
  let printCalls = 0;
  let setTimeoutCalls = 0;

  const mockDocument = {
    documentElement: {
      classList: {
        add: (...names: string[]) => names.forEach((n) => classes.add(n)),
        remove: (...names: string[]) => names.forEach((n) => classes.delete(n)),
        contains: (name: string) => classes.has(name),
      },
    },
    head: {
      appendChild: (el: { id: string; textContent: string; remove: () => void }) => {
        if (el.id) elementsById.set(el.id, el);
        return el;
      },
    },
    getElementById: (id: string) => elementsById.get(id) ?? null,
    createElement: () => {
      const el = {
        id: '',
        textContent: '',
        remove: () => {
          if (el.id) elementsById.delete(el.id);
        },
      };
      return el;
    },
  };

  const mockWindow = {
    addEventListener: (event: string, listener: () => void) => {
      if (event === 'afterprint') afterprintListeners.add(listener);
    },
    removeEventListener: (event: string, listener: () => void) => {
      if (event === 'afterprint') afterprintListeners.delete(listener);
    },
    matchMedia: () => ({
      matches: false,
      addEventListener: (event: string, listener: (e: { matches: boolean }) => void) => {
        if (event === 'change') mediaListeners.add(listener);
      },
      removeEventListener: (event: string, listener: (e: { matches: boolean }) => void) => {
        if (event === 'change') mediaListeners.delete(listener);
      },
    }),
    requestAnimationFrame: (cb: () => void) => {
      rafQueue.push(cb);
      return rafQueue.length;
    },
    print: () => {
      printCalls += 1;
    },
    setTimeout: () => {
      setTimeoutCalls += 1;
      return 0;
    },
  };

  Object.defineProperty(globalThis, 'document', {
    value: mockDocument,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'window', {
    value: mockWindow,
    configurable: true,
    writable: true,
  });

  try {
    triggerScopedPrint('doc-press');

    assert.equal(classes.has('pw-print-doc-press'), true);
    const styleEl = mockDocument.getElementById('pw-dynamic-page-style');
    assert.ok(styleEl);
    assert.equal(styleEl.textContent, '@page { size: 230mm 317mm; margin: 0; }');
    assert.equal(printCalls, 0);

    // Flush both animation frames
    while (rafQueue.length > 0) {
      const next = rafQueue.shift();
      next?.();
    }

    assert.equal(printCalls, 1);
    assert.equal(setTimeoutCalls, 0);
    // Print styles must remain intact while Print Preview is open
    assert.equal(classes.has('pw-print-doc-press'), true);
    assert.ok(mockDocument.getElementById('pw-dynamic-page-style'));

    // Fire afterprint and verify full idempotent cleanup
    for (const listener of [...afterprintListeners]) {
      listener();
    }

    assert.equal(classes.has('pw-print-doc-press'), false);
    assert.equal(mockDocument.getElementById('pw-dynamic-page-style'), null);
    assert.equal(afterprintListeners.size, 0);
    assert.equal(mediaListeners.size, 0);
  } finally {
    if (originalDocument) {
      Object.defineProperty(globalThis, 'document', originalDocument);
    } else {
      delete (globalThis as Record<string, unknown>).document;
    }
    if (originalWindow) {
      Object.defineProperty(globalThis, 'window', originalWindow);
    } else {
      delete (globalThis as Record<string, unknown>).window;
    }
  }
});

test('Markdown and JSON exports round-trip embedded figure assets without base64 clutter', async () => {
  const pngUri = 'data:image/png;base64,iVBORw0KGgo=';
  const sample = createSampleFormalDocument('2026-12-01T00:00:00.000Z');
  const draft = sample.draft!;
  const chapter = draft.sections.find((s) => s.type === 'prose')!;
  chapter.body = '![Code Generated Image (1)](asset:code-generated-image-1.png)\nFigure: Code Generated Image (1)';
  draft.assets = {
    'code-generated-image-1.png': pngUri,
    'orphaned-unused.png': 'data:image/png;base64,DEAD',
  };

  // JSON backup retains all uploaded assets (including pre-uploaded unused files)
  const exportedJsonDraft = buildDraftExportPayload(draft, draft.backpageSettings);
  assert.deepEqual(exportedJsonDraft.assets, {
    'code-generated-image-1.png': pngUri,
    'orphaned-unused.png': 'data:image/png;base64,DEAD',
  });
  const [reimportedJson] = await parseImportedFiles(
    [makeMockFile('is-std-001.pageworks.json', JSON.stringify(exportedJsonDraft))],
    0
  );
  assert.deepEqual(reimportedJson.draft?.assets, {
    'code-generated-image-1.png': pngUri,
    'orphaned-unused.png': 'data:image/png;base64,DEAD',
  });

  // Markdown export uses readable CommonMark reference definitions and re-imports cleanly into draft.assets
  const md = buildFormalDocumentMarkdown({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    backpageSettings: draft.backpageSettings,
    assets: draft.assets,
  });
  assert.match(md, /!\[Code Generated Image \(1\)\]\[code-generated-image-1\.png\]/);
  assert.match(md, /^\[code-generated-image-1\.png\]: data:image\/png;base64,iVBORw0KGgo=$/m);
  assert.doesNotMatch(md, /orphaned-unused\.png/);

  const [reimportedMd] = await parseImportedFiles(
    [makeMockFile('exported.md', md)],
    0
  );
  const reimportedChapter = reimportedMd.draft?.sections.find((s) => s.type === 'prose');
  assert.ok(reimportedChapter);
  assert.match(reimportedChapter.body, /!\[Code Generated Image \(1\)\]\(asset:code-generated-image-1\.png\)/);
  assert.doesNotMatch(reimportedChapter.body, /data:image\/png;base64/);
  assert.equal(reimportedMd.draft?.assets?.['code-generated-image-1.png'], pngUri);
});

test('running-header section option survives .pageworks.json export/import and defaults to shown (#186)', async () => {
  const sampleDoc = createSampleFormalDocument('2026-12-01T00:00:00.000Z');
  const legacyDraft = { ...sampleDoc.draft! };
  delete legacyDraft.showRunningHeaderSection;

  const [legacy] = await parseImportedFiles(
    [makeMockFile('legacy.pageworks.json', JSON.stringify(legacyDraft))],
    0
  );
  assert.equal(legacy.draft?.showRunningHeaderSection, undefined);
  assert.equal(resolveShowRunningHeaderSection(legacy.draft), true);

  const offPayload = buildDraftExportPayload({ ...sampleDoc.draft!, showRunningHeaderSection: false });
  assert.equal(offPayload.showRunningHeaderSection, false);
  const [off] = await parseImportedFiles(
    [makeMockFile('off.pageworks.json', JSON.stringify(offPayload))],
    0
  );
  assert.equal(resolveShowRunningHeaderSection(off.draft), false);
});
