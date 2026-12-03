import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef } from 'pdf-lib';

export interface PdfBookmarkEntry {
  title: string;
  /** 1-based page index inside the saved PDF */
  pageNumber: number;
}

const MM_TO_PT = 72 / 25.4;
export const PRESS_SHEET_WIDTH_PT = 230 * MM_TO_PT;
export const PRESS_SHEET_HEIGHT_PT = 317 * MM_TO_PT;
const PRESS_TRIM_INSET_PT = 10 * MM_TO_PT;
const PRESS_BLEED_INSET_PT = 7 * MM_TO_PT;
const A4_WIDTH_PT = 210 * MM_TO_PT;
const A4_HEIGHT_PT = 297 * MM_TO_PT;
const BLEED_WIDTH_PT = 216 * MM_TO_PT;
const BLEED_HEIGHT_PT = 303 * MM_TO_PT;

export interface PdfFinishMetadata {
  title: string;
  author?: string;
  subject?: string;
  keywords?: string[];
  language?: string;
  bookmarks?: PdfBookmarkEntry[];
  /** Explicitly apply A4 TrimBox (210x297 mm) and BleedBox (216x303 mm) to 230x317 mm press sheets. */
  applyPressBoxes?: boolean;
}

/**
 * Post-processes a browser-printed PDF using pdf-lib to inject ISO 32000-1 metadata
 * (Title, Author, Subject, Creator, Language, DisplayDocTitle), Press TrimBox/BleedBox
 * for 230 x 317 mm press sheets (H5 / E01 §5.3.4), and clickable PDF bookmarks.
 */
export async function finishPdfBytes(
  sourceBytes: Uint8Array | ArrayBuffer,
  meta: PdfFinishMetadata
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(sourceBytes);
  const title = (meta.title || 'Standards Pageworks Document').trim();
  const author = (meta.author || 'Irvantri Standards').trim();
  const subject = (meta.subject || 'Controlled document exported by Standards Pageworks').trim();
  const lang = (meta.language || 'en-US').trim();

  pdfDoc.setTitle(title, { showInWindowTitleBar: true });
  pdfDoc.setAuthor(author);
  pdfDoc.setSubject(subject);
  pdfDoc.setCreator('Standards Pageworks');
  pdfDoc.setProducer('Irvantri Standards Pageworks (pdf-lib)');
  if (meta.keywords && meta.keywords.length > 0) {
    pdfDoc.setKeywords(meta.keywords);
  }
  pdfDoc.setModificationDate(new Date());

  // Set ISO 32000-1 catalog language (/Lang)
  pdfDoc.catalog.set(PDFName.of('Lang'), PDFHexString.fromText(lang));

  // Set TrimBox (A4) and BleedBox (A4 + 3 mm) on 230 x 317 mm press sheets (E01 §5.3.4)
  const pages = pdfDoc.getPages();
  for (const page of pages) {
    const { width, height } = page.getSize();
    const isPressSheet =
      Math.abs(width - PRESS_SHEET_WIDTH_PT) <= 3 &&
      Math.abs(height - PRESS_SHEET_HEIGHT_PT) <= 3;
    if (isPressSheet || meta.applyPressBoxes) {
      page.setTrimBox(PRESS_TRIM_INSET_PT, PRESS_TRIM_INSET_PT, A4_WIDTH_PT, A4_HEIGHT_PT);
      page.setBleedBox(PRESS_BLEED_INSET_PT, PRESS_BLEED_INSET_PT, BLEED_WIDTH_PT, BLEED_HEIGHT_PT);
    }
  }

  // Build top-level PDF outline bookmarks (/Outlines) when entries map to existing pages
  const validBookmarks = (meta.bookmarks || []).filter(
    (b) => b.title.trim().length > 0 && b.pageNumber >= 1 && b.pageNumber <= pages.length
  );

  if (validBookmarks.length > 0) {
    const context = pdfDoc.context;
    const outlineRootRef = context.nextRef();
    const itemRefs: PDFRef[] = validBookmarks.map(() => context.nextRef());

    validBookmarks.forEach((entry, idx) => {
      const targetPage = pages[entry.pageNumber - 1];
      const destArray = PDFArray.withContext(context);
      destArray.push(targetPage.ref);
      destArray.push(PDFName.of('Fit'));

      const itemMap = new Map<PDFName, unknown>([
        [PDFName.of('Title'), PDFHexString.fromText(entry.title.trim())],
        [PDFName.of('Parent'), outlineRootRef],
        [PDFName.of('Dest'), destArray],
      ]);
      if (idx > 0) {
        itemMap.set(PDFName.of('Prev'), itemRefs[idx - 1]);
      }
      if (idx < itemRefs.length - 1) {
        itemMap.set(PDFName.of('Next'), itemRefs[idx + 1]);
      }
      const itemDict = PDFDict.fromMapWithContext(itemMap as Map<PDFName, any>, context);
      context.assign(itemRefs[idx], itemDict);
    });

    const outlineRootDict = PDFDict.fromMapWithContext(
      new Map<PDFName, any>([
        [PDFName.of('Type'), PDFName.of('Outlines')],
        [PDFName.of('First'), itemRefs[0]],
        [PDFName.of('Last'), itemRefs[itemRefs.length - 1]],
        [PDFName.of('Count'), PDFNumber.of(itemRefs.length)],
      ]),
      context
    );
    context.assign(outlineRootRef, outlineRootDict);
    pdfDoc.catalog.set(PDFName.of('Outlines'), outlineRootRef);
    pdfDoc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
  }

  return pdfDoc.save();
}
