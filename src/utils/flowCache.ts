import type {
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  PresentationDraft,
  RevisionRow,
  SlideItem,
} from '../types/pageworks';
import type { CrossReferenceIndex, SliceRenderCounters } from './crossReferences';
import { getContentsRows } from './documentFrame';
import { footnoteIdsReferencedOn } from './footnotes';
import { ExpandedA4Page, findPageNumForLine } from './markdownTable';

const XREF_TARGET_RE = /\]\(#([A-Za-z0-9_-]+)/g;
const ASSET_REF_RE = /asset:([A-Za-z0-9_-]+)/g;

/**
 * Extracts unique `#targetId` cross-reference target IDs mentioned in Markdown text,
 * in order of appearance.
 */
export function extractReferencedXrefIds(markdown: string): string[] {
  if (!markdown || !markdown.includes('](#')) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  XREF_TARGET_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = XREF_TARGET_RE.exec(markdown)) !== null) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      ids.push(m[1]);
    }
  }
  return ids;
}

/**
 * Extracts unique `asset:<id>` figure asset IDs mentioned in Markdown text.
 */
export function extractReferencedAssetIds(markdown: string): string[] {
  if (!markdown || !markdown.includes('asset:')) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  ASSET_REF_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ASSET_REF_RE.exec(markdown)) !== null) {
    if (!seen.has(m[1])) {
      seen.add(m[1]);
      ids.push(m[1]);
    }
  }
  return ids;
}

/** Fast non-cryptographic hash for large asset data URIs so fingerprints stay compact. */
function hashString(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${input.length}:${(h >>> 0).toString(36)}`;
}

export function serializeSliceCounters(counters: SliceRenderCounters | undefined): string {
  if (!counters) return '';
  return `${counters.figureStartIndex}|${counters.tableStartIndex}|${counters.h2Start}|${counters.h3Start}|${counters.appendixLetter ?? ''}`;
}

export function serializeReferencedXrefs(
  markdown: string,
  xrefIndex: CrossReferenceIndex | undefined
): string {
  const ids = extractReferencedXrefIds(markdown);
  if (ids.length === 0) return '';
  return ids
    .map((id) => {
      const target = xrefIndex?.anchors.get(id);
      if (!target) return `${id}:!`;
      return `${id}:${target.label}|${target.numberLabel}|${target.title}|${target.pageNum}`;
    })
    .join('\u001f');
}

export function serializeReferencedAssets(
  markdown: string,
  assets: FigureAssetMap | undefined
): string {
  const ids = extractReferencedAssetIds(markdown);
  if (ids.length === 0) return '';
  return ids
    .map((id) => {
      const uri = assets?.[id];
      return uri === undefined ? `${id}:!` : `${id}:${hashString(uri)}`;
    })
    .join('\u001f');
}

/**
 * Fingerprint for the document's footnote definition probes (`[data-fn-measure-root]`).
 * Changes only when any footnote definition text, cross-reference inside a definition,
 * font generation, or global column width changes.
 */
export function computeFootnoteDefsFingerprint(
  footnoteDefsById: ReadonlyMap<string, string>,
  xrefIndex: CrossReferenceIndex | undefined,
  fontGeneration: number,
  globalWidthPx: number
): string {
  if (footnoteDefsById.size === 0) return `empty:${fontGeneration}:${Math.round(globalWidthPx)}`;
  const entries: string[] = [];
  for (const [id, text] of footnoteDefsById.entries()) {
    entries.push(`${id}=${text}|${serializeReferencedXrefs(text, xrefIndex)}`);
  }
  return `${fontGeneration}:${Math.round(globalWidthPx)}:${entries.join('\u001e')}`;
}

/**
 * Fingerprint for cover fit measurement (`[data-cover-measure]`).
 */
export function computeCoverFingerprint(
  coverSecId: string | undefined,
  cover: DocumentCover,
  fontGeneration: number,
  globalWidthPx: number
): string {
  return JSON.stringify([coverSecId ?? '', cover, fontGeneration, Math.round(globalWidthPx)]);
}

export interface SheetFingerprintInput {
  page: ExpandedA4Page;
  sections: readonly DocumentSection[];
  basePages: readonly ExpandedA4Page[];
  distributionRows: readonly DistributionRow[];
  revisionRows: readonly RevisionRow[];
  xrefIndex: CrossReferenceIndex | undefined;
  footnoteDefsById: ReadonlyMap<string, string>;
  footnoteHeightById: ReadonlyMap<string, number>;
  footnoteRuleOverheadMm: number;
  assets: FigureAssetMap | undefined;
  fontGeneration: number;
  globalWidthPx: number;
}

/**
 * Deterministic fingerprint of every input that can affect a measured A4 sheet's DOM
 * geometry and `SliceFlow` pagination result. Clean sheets with matching fingerprints
 * skip DOM measurement completely.
 */
export function computeSheetFingerprint(input: SheetFingerprintInput): string {
  const {
    page,
    sections,
    basePages,
    distributionRows,
    revisionRows,
    xrefIndex,
    footnoteDefsById,
    footnoteHeightById,
    footnoteRuleOverheadMm,
    assets,
    fontGeneration,
    globalWidthPx,
  } = input;
  const widthKey = Math.round(globalWidthPx);
  const { sec, slice } = page;

  if (slice.kind === 'prose') {
    const refFnIds = footnoteIdsReferencedOn(slice.markdown, footnoteDefsById);
    const fnKey =
      refFnIds.length === 0
        ? ''
        : `${footnoteRuleOverheadMm.toFixed(3)}:${refFnIds
            .map((id) => {
              const defText = footnoteDefsById.get(id) ?? '';
              const h = footnoteHeightById.get(id) ?? 0;
              return `${id}=${h.toFixed(3)}:${defText}`;
            })
            .join('\u001f')}`;
    const counters = serializeSliceCounters(xrefIndex?.sliceCounters.get(page.pageKey));
    const xrefs = serializeReferencedXrefs(slice.markdown, xrefIndex);
    const assetKey = serializeReferencedAssets(slice.markdown, assets);
    return JSON.stringify([
      'prose',
      fontGeneration,
      widthKey,
      sec.group,
      sec.num ?? '',
      sec.label,
      slice.markdown,
      slice.showSectionHeading,
      slice.tableStartIndex,
      slice.startLine,
      Boolean(slice.continuesTable),
      counters,
      xrefs,
      fnKey,
      assetKey,
    ]);
  }

  if (sec.type === 'auto') {
    const rows = getContentsRows(sections as DocumentSection[]).map((row) => [
      row.key,
      row.level,
      row.number,
      row.title,
      findPageNumForLine(basePages as ExpandedA4Page[], row.sectionId, row.line ?? 0) ??
        sections.findIndex((x) => x.id === row.sectionId) + 1,
    ]);
    return JSON.stringify(['auto', fontGeneration, widthKey, sec.label, rows]);
  }

  if (sec.type === 'distribution') {
    return JSON.stringify(['distribution', fontGeneration, widthKey, sec.label, distributionRows]);
  }

  if (sec.type === 'revisions') {
    return JSON.stringify(['revisions', fontGeneration, widthKey, sec.label, revisionRows]);
  }

  return JSON.stringify([sec.type, fontGeneration, widthKey, sec.label]);
}

/**
 * Deterministic fingerprint of every input that can affect a 16:9 slide's rendered height
 * and overflow state in `PresentationEditor`.
 */
export function computeSlideFingerprint(
  slide: SlideItem,
  deck: Pick<PresentationDraft, 'code' | 'version' | 'owner' | 'date' | 'status'>,
  totalSlides: number,
  fontGeneration: number
): string {
  return JSON.stringify([
    fontGeneration,
    totalSlides,
    slide.num,
    slide.layout,
    slide.title,
    slide.body,
    slide.footerNote ?? '',
    deck.code,
    deck.version,
    deck.owner,
    deck.date,
    deck.status,
  ]);
}
