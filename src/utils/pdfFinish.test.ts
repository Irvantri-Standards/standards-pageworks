import test from 'node:test';
import assert from 'node:assert/strict';
import { PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber } from 'pdf-lib';
import { finishPdfBytes } from './pdfFinish.ts';

async function createSamplePdf(pageCount: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    doc.addPage([595.28, 841.89]); // A4 portrait in points
  }
  return doc.save();
}

test('finishPdfBytes applies default ISO 32000-1 metadata, /Lang, and DisplayDocTitle', async () => {
  const source = await createSamplePdf(2);
  const finished = await finishPdfBytes(source, { title: '' });

  const doc = await PDFDocument.load(finished, { updateMetadata: false });
  assert.equal(doc.getPageCount(), 2);
  assert.equal(doc.getTitle(), 'Standards Pageworks Document');
  assert.equal(doc.getAuthor(), 'Irvantri Standards');
  assert.equal(doc.getSubject(), 'Controlled document exported by Standards Pageworks');
  assert.equal(doc.getCreator(), 'Standards Pageworks');
  assert.equal(doc.getProducer(), 'Irvantri Standards Pageworks (pdf-lib)');

  const lang = doc.catalog.lookup(PDFName.of('Lang'));
  assert.ok(lang instanceof PDFHexString, 'Catalog /Lang must be a PDFHexString');
  assert.equal(lang.decodeText(), 'en-US');

  const viewerPrefs = doc.catalog.lookup(PDFName.of('ViewerPreferences'));
  assert.ok(viewerPrefs instanceof PDFDict, 'Catalog /ViewerPreferences must be set');
  assert.equal(String(viewerPrefs.get(PDFName.of('DisplayDocTitle'))), 'true');

  assert.equal(doc.catalog.get(PDFName.of('Outlines')), undefined);
  assert.equal(doc.catalog.get(PDFName.of('PageMode')), undefined);
});

test('finishPdfBytes preserves custom Unicode metadata, keywords, and custom language', async () => {
  const source = await createSamplePdf(1);
  const finished = await finishPdfBytes(source, {
    title: 'Supplier Onboarding — Procedure (v2.1)',
    author: 'Hary Irfantri',
    subject: 'Controlled Operations Standard',
    keywords: ['E05', 'ISO-32000', 'Pageworks'],
    language: 'id-ID',
  });

  const doc = await PDFDocument.load(finished, { updateMetadata: false });
  assert.equal(doc.getTitle(), 'Supplier Onboarding — Procedure (v2.1)');
  assert.equal(doc.getAuthor(), 'Hary Irfantri');
  assert.equal(doc.getSubject(), 'Controlled Operations Standard');
  assert.equal(doc.getKeywords(), 'E05 ISO-32000 Pageworks');

  const lang = doc.catalog.lookup(PDFName.of('Lang'));
  assert.ok(lang instanceof PDFHexString);
  assert.equal(lang.decodeText(), 'id-ID');
});

test('finishPdfBytes builds linked /Outlines bookmark chain and sets PageMode UseOutlines', async () => {
  const source = await createSamplePdf(4);
  const finished = await finishPdfBytes(source, {
    title: 'Architecture Specification',
    bookmarks: [
      { title: '1 Purpose', pageNumber: 1 },
      { title: '2 Scope — Overview', pageNumber: 2 },
      { title: 'Appendix A', pageNumber: 4 },
    ],
  });

  const doc = await PDFDocument.load(finished, { updateMetadata: false });
  assert.equal(String(doc.catalog.get(PDFName.of('PageMode'))), '/UseOutlines');

  const outlineRoot = doc.catalog.lookup(PDFName.of('Outlines'), PDFDict);
  assert.equal(String(outlineRoot.get(PDFName.of('Type'))), '/Outlines');
  const count = outlineRoot.lookup(PDFName.of('Count'), PDFNumber);
  assert.equal(count.asNumber(), 3);

  const firstRef = outlineRoot.get(PDFName.of('First'));
  const lastRef = outlineRoot.get(PDFName.of('Last'));
  assert.ok(firstRef && lastRef);

  const titles: string[] = [];
  let currentRef: unknown = firstRef;
  let guard = 0;
  while (currentRef && guard < 10) {
    guard++;
    const item = doc.context.lookup(currentRef as any, PDFDict);
    const titleHex = item.lookup(PDFName.of('Title'), PDFHexString);
    titles.push(titleHex.decodeText());
    currentRef = item.get(PDFName.of('Next'));
  }

  assert.deepEqual(titles, ['1 Purpose', '2 Scope — Overview', 'Appendix A']);
});

test('finishPdfBytes filters out invalid bookmark entries cleanly', async () => {
  const source = await createSamplePdf(2);
  const finished = await finishPdfBytes(source, {
    title: 'Filtered Outlines Test',
    bookmarks: [
      { title: '   ', pageNumber: 1 },
      { title: 'Before Page 1', pageNumber: 0 },
      { title: 'Valid Entry', pageNumber: 2 },
      { title: 'Past End', pageNumber: 5 },
    ],
  });

  const doc = await PDFDocument.load(finished);
  const outlineRoot = doc.catalog.lookup(PDFName.of('Outlines'), PDFDict);
  const count = outlineRoot.lookup(PDFName.of('Count'), PDFNumber);
  assert.equal(count.asNumber(), 1);
  assert.equal(outlineRoot.get(PDFName.of('First')), outlineRoot.get(PDFName.of('Last')));
});

test('finishPdfBytes rejects non-PDF byte payloads', async () => {
  const notAPdf = new TextEncoder().encode('<html>not a pdf</html>');
  await assert.rejects(
    () => finishPdfBytes(notAPdf, { title: 'Invalid' }),
    /Failed to parse PDF|No PDF header found/i
  );
});
