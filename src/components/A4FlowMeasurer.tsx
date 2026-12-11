import { useDeferredValue, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  RevisionRow,
} from '../types/pageworks';
import { buildCrossReferenceIndex, CrossReferenceIndex } from '../utils/crossReferences';
import { getPageRole, MAIN_BODY_HEIGHT_MM, MAIN_BODY_WIDTH_MM } from '../utils/documentFrame';
import { FLOW_TOLERANCE_MM, FlowUnit, layoutFlow } from '../utils/flowLayout';
import {
  computeFootnoteFooterHeightMm,
  extractFootnoteDefinitions,
  footnoteIdsReferencedOn,
} from '../utils/footnotes';
import {
  DocumentFlow,
  expandSectionsToA4Pages,
  ProsePageSlice,
  SliceFlow,
  splitProseSliceAtBreaks,
} from '../utils/markdownTable';
import { mapRenderedOffsetToSourceOffset } from '../utils/paragraphSplit';
import { A4SheetContent } from './A4SheetContent';
import { renderFootnoteFooterNodes } from './A4MarkdownRenderer';
import type { CoverFit } from '../utils/preflight';

// Lays out every body page once in an unclipped 170 mm column (hidden, outside
// the app shell), measures its blocks, list items and table rows, and reports
// where the 225 mm body boxes break (`layoutFlow`). The preview and the print
// export both apply the same result through `expandSectionsToA4Pages(…, flow)`.

interface A4FlowMeasurerProps {
  sections: DocumentSection[];
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings: BackpageSettings;
  assets?: FigureAssetMap;
  onFlow: (flow: DocumentFlow) => void;
  /** E01 §5.5.5: reports whether the cover title block and metadata panel fit their boxes. */
  onCoverFit?: (fit: CoverFit) => void;
}

function textNodesOf(root: Node): Text[] {
  const out: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n: Node | null;
  while ((n = walker.nextNode())) out.push(n as Text);
  return out;
}

function offsetToNodePosition(textNodes: Text[], flatOffset: number): { node: Text; offset: number } | null {
  let remaining = flatOffset;
  for (const node of textNodes) {
    const len = node.data.length;
    if (remaining <= len) return { node, offset: remaining };
    remaining -= len;
  }
  const last = textNodes[textNodes.length - 1];
  return last ? { node: last, offset: last.data.length } : null;
}

/**
 * Finds where each rendered line of a paragraph begins by binary-searching word
 * boundaries against `Range.getClientRects()` (one rect per visual line, for the plain
 * inline content a paragraph holds). Returns each line's height (mm) and, for every
 * line after the first, the offset into the paragraph's rendered text (`el.textContent`)
 * where it begins — `mapRenderedOffsetToSourceOffset` turns that into a place to split
 * the paragraph's own Markdown source (issue #183). Returns null for a single line, or
 * for a paragraph with no internal word boundary to split at.
 */
function measureParagraphLines(el: HTMLElement, mmPerPx: number): { heightsMm: number[]; renderedOffsets: number[] } | null {
  const text = el.textContent || '';
  const textNodes = textNodesOf(el);
  if (!textNodes.length || !text.trim()) return null;

  const fullRange = document.createRange();
  fullRange.selectNodeContents(el);
  const lineRects = Array.from(fullRange.getClientRects());
  if (lineRects.length < 2) return null; // a single rendered line: nothing to split.

  const heightsMm = lineRects.map((r) => (r.bottom - r.top) * mmPerPx);

  // Candidate split offsets: right after each run of whitespace (word boundaries).
  const candidates: number[] = [];
  const wsRe = /\s+/g;
  let m: RegExpExecArray | null;
  while ((m = wsRe.exec(text)) !== null) candidates.push(m.index + m[0].length);
  if (!candidates.length) return null; // one unbreakable run of text.

  const rectCountAt = (offset: number): number => {
    const pos = offsetToNodePosition(textNodes, offset);
    if (!pos) return 0;
    const r = document.createRange();
    r.setStart(el, 0);
    r.setEnd(pos.node, pos.offset);
    return r.getClientRects().length;
  };

  const renderedOffsets: number[] = [];
  for (let i = 0; i < lineRects.length - 1; i += 1) {
    // Smallest candidate whose range already touches line `i + 1` (0-based): the start
    // of that line's own content.
    let lo = 0;
    let hi = candidates.length - 1;
    let found = candidates[candidates.length - 1];
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (rectCountAt(candidates[mid]) > i + 1) {
        found = candidates[mid];
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    renderedOffsets.push(found);
  }
  return { heightsMm, renderedOffsets };
}

function collectFlowUnits(body: HTMLElement, mmPerPx: number, xrefIndex?: CrossReferenceIndex): FlowUnit[] {
  const origin = body.getBoundingClientRect().top;
  const mm = (px: number) => (px - origin) * mmPerPx;
  const lineOf = (el: Element) => Number((el as HTMLElement).dataset.pwLine);
  const units: FlowUnit[] = [];
  const add = (el: Element, extra: Partial<FlowUnit> = {}) => {
    const r = el.getBoundingClientRect();
    units.push({ line: lineOf(el), top: mm(r.top), bottom: mm(r.bottom), ...extra });
  };

  for (const el of Array.from(body.children) as HTMLElement[]) {
    if (el.dataset.pwLine === undefined) continue;
    const unit = el.dataset.pwUnit;
    if (unit === 'break') {
      const prevBottom = units.length ? units[units.length - 1].bottom : 0;
      units.push({ line: lineOf(el), top: prevBottom, bottom: prevBottom, breakAfter: true });
      continue;
    }
    if (unit === 'list') {
      el.querySelectorAll(':scope > li[data-pw-line]').forEach((li) => add(li));
      continue;
    }
    if (unit === 'table') {
      const thead = el.querySelector('thead');
      const [headerLine, delimiterLine] = (el.dataset.pwHead || '').split(',').map(Number);
      if (!thead) {
        add(el);
        continue;
      }
      const head = thead.getBoundingClientRect();
      const table = { headerLine, delimiterLine, headerHeight: head.height * mmPerPx };
      const top = el.getBoundingClientRect().top;
      units.push({ line: lineOf(el), top: mm(top), bottom: mm(head.bottom), keepWithNext: true });
      el.querySelectorAll('tbody > tr[data-pw-line]').forEach((tr) => add(tr, { table }));
      const source = el.querySelector(':scope > .pw-doc-tsource[data-pw-line]');
      if (source) {
        units[units.length - 1].keepWithNext = true;
        add(source);
      }
      continue;
    }
    if (unit === 'para') {
      const measured = measureParagraphLines(el, mmPerPx);
      if (measured) {
        const raw = el.dataset.pwRaw ?? '';
        units.push({
          line: lineOf(el),
          top: mm(el.getBoundingClientRect().top),
          bottom: mm(el.getBoundingClientRect().bottom),
          lineHeights: measured.heightsMm,
          breakOffsets: measured.renderedOffsets.map((offset) => mapRenderedOffsetToSourceOffset(raw, offset, xrefIndex)),
          endLine: Number(el.dataset.pwLineEnd),
        });
        continue;
      }
      add(el);
      continue;
    }
    add(el, unit === 'keep' ? { keepWithNext: true } : {});
  }
  return units;
}

/**
 * Reads the page-foot footnote footer's mm height from the hidden probes rendered by
 * `A4FlowMeasurer` (one `.pw-doc-fnarea[data-fn-id]` per document footnote id, plus one
 * empty `.pw-doc-fnarea[data-fn-rule-probe]` for the rule/spacing every footer pays
 * once). Both use the exact same `renderFootnoteFooterNodes` markup the real page-foot
 * footer renders, so what gets measured here is what actually prints (issue #184).
 */
function measureFootnoteHeights(root: HTMLElement): { heightById: Map<string, number>; ruleOverheadMm: number } {
  const heightById = new Map<string, number>();
  const measureRoot = root.querySelector<HTMLElement>('[data-fn-measure-root]');
  if (!measureRoot) return { heightById, ruleOverheadMm: 0 };
  const mmPerPx = 170 / (measureRoot.getBoundingClientRect().width || 1);
  const ruleProbe = measureRoot.querySelector<HTMLElement>('[data-fn-rule-probe]');
  const ruleOverheadMm = ruleProbe ? ruleProbe.getBoundingClientRect().height * mmPerPx : 0;
  measureRoot.querySelectorAll<HTMLElement>('[data-fn-id]').forEach((el) => {
    const id = el.dataset.fnId as string;
    const ownHeightMm = el.getBoundingClientRect().height * mmPerPx;
    heightById.set(id, Math.max(0, ownHeightMm - ruleOverheadMm));
  });
  return { heightById, ruleOverheadMm };
}

/** Bounds the footnote-reservation iteration (issue #184): footnote height depends on
 * which page a reference lands on, which depends on the reservation. Real documents
 * converge in one or two passes (footnote text is normally much shorter than the body
 * content around it); this caps the rare pathological case rather than looping forever. */
const MAX_FOOTNOTE_PASSES = 4;

function reserveMmEqual(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, idx) => Math.abs(v - b[idx]) < 0.01);
}

/**
 * Lays out one prose slice's units, reserving page-foot footnote footer height so a
 * footnote at the bottom of a nearly-full page is never clipped (issue #184). Each pass
 * re-derives, from the previous pass's own breaks, which footnote ids land on which
 * page (`splitProseSliceAtBreaks` + `footnoteIdsReferencedOn`) and the mm that page's
 * footer then needs; it stops once a pass asks for the same reservation as the last.
 */
function layoutFlowWithFootnotes(
  units: FlowUnit[],
  slice: Extract<ProsePageSlice, { kind: 'prose' }> | undefined,
  footnoteDefsById: ReadonlyMap<string, string>,
  footnoteHeightById: ReadonlyMap<string, number>,
  footnoteRuleOverheadMm: number
) {
  let result = layoutFlow(units, MAIN_BODY_HEIGHT_MM);
  if (!slice || footnoteDefsById.size === 0) return result;

  let reserve: number[] = [];
  for (let pass = 0; pass < MAX_FOOTNOTE_PASSES; pass += 1) {
    const parts = splitProseSliceAtBreaks(slice, result.breaks);
    const nextReserve = parts.map((part) =>
      computeFootnoteFooterHeightMm(
        footnoteIdsReferencedOn(part.markdown, footnoteDefsById),
        footnoteHeightById,
        footnoteRuleOverheadMm
      )
    );
    if (reserveMmEqual(reserve, nextReserve)) break;
    reserve = nextReserve;
    result = layoutFlow(units, MAIN_BODY_HEIGHT_MM, reserve);
  }
  return result;
}

function serializeFlow(flow: DocumentFlow): string {
  return JSON.stringify([...flow.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

export function A4FlowMeasurer(props: A4FlowMeasurerProps) {
  const sections = useDeferredValue(props.sections);
  const cover = useDeferredValue(props.cover);
  const distributionRows = useDeferredValue(props.distributionRows);
  const revisionRows = useDeferredValue(props.revisionRows);
  const assets = useDeferredValue(props.assets);
  const { backpageSettings, onFlow, onCoverFit } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const lastSent = useRef<string>('[]');
  const lastCoverFit = useRef<string>('');
  const coverSec = useMemo(() => sections.find((s) => getPageRole(s) === 'cover'), [sections]);

  const basePages = useMemo(() => expandSectionsToA4Pages(sections), [sections]);
  const xrefIndex = useMemo(
    () => buildCrossReferenceIndex({ sections, expandedPages: basePages }),
    [sections, basePages]
  );
  const measured = useMemo(
    () => basePages.filter((p) => getPageRole(p.sec) === 'main' && p.slice.kind !== 'landscape-table'),
    [basePages]
  );
  // Page-foot footnotes (issue #184): every `[^id]: text` definition in the document,
  // and each unflowed slice's own markdown (pre-split), keyed the same way `measure()`
  // keys its `[data-flow-key]` sheets, so the per-page footnote reservation below can
  // reconstruct which id lands on which page without re-expanding the whole document.
  const footnoteDefsById = useMemo(() => extractFootnoteDefinitions(sections), [sections]);
  const sliceByFlowKey = useMemo(
    () => new Map(measured.map((p) => [p.flowKey, p.slice] as const)),
    [measured]
  );

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;

    const measure = () => {
      const flow = new Map<string, SliceFlow>();
      const { heightById: footnoteHeightById, ruleOverheadMm: footnoteRuleOverheadMm } =
        measureFootnoteHeights(root);
      root.querySelectorAll<HTMLElement>('[data-flow-key]').forEach((sheet) => {
        const body = sheet.querySelector<HTMLElement>('.pw-doc-body');
        if (!body) return;
        const rect = body.getBoundingClientRect();
        if (rect.width === 0) return;
        // Correct for any transform on an ancestor: the column is 170 mm wide by definition.
        const mmPerPx = MAIN_BODY_WIDTH_MM / rect.width;
        const key = sheet.dataset.flowKey!;
        if (sheet.dataset.flowKind !== 'prose') {
          if (rect.height * mmPerPx > MAIN_BODY_HEIGHT_MM + FLOW_TOLERANCE_MM) {
            flow.set(key, { breaks: [], overflowPages: [0] });
          }
          return;
        }
        const units = collectFlowUnits(body, mmPerPx, xrefIndex);
        const slice = sliceByFlowKey.get(key);
        const result = layoutFlowWithFootnotes(
          units,
          slice?.kind === 'prose' ? slice : undefined,
          footnoteDefsById,
          footnoteHeightById,
          footnoteRuleOverheadMm
        );
        if (result.breaks.length || result.overflowPages.length) flow.set(key, result);
      });
      const coverPage = root.querySelector<HTMLElement>('[data-cover-measure]');
      if (coverPage && onCoverFit) {
        const titles = coverPage.querySelector<HTMLElement>('.pw-doc-titles');
        const panel = coverPage.querySelector<HTMLElement>('.pw-doc-panel');
        const fit: CoverFit = {
          // 1 px tolerance for sub-pixel rounding of the 92 mm box
          titlesOverflow: titles ? titles.scrollHeight > titles.clientHeight + 1 : false,
          panelOverlap:
            titles && panel
              ? titles.getBoundingClientRect().bottom > panel.getBoundingClientRect().top + 1
              : false,
        };
        const key = JSON.stringify(fit);
        if (key !== lastCoverFit.current) {
          lastCoverFit.current = key;
          onCoverFit(fit);
        }
      }
      const serialized = serializeFlow(flow);
      if (serialized !== lastSent.current) {
        lastSent.current = serialized;
        onFlow(flow);
      }
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    schedule();
    // Images and late web fonts change block heights after the first layout.
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    root.querySelectorAll('.pw-doc-body').forEach((el) => ro?.observe(el));
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    fonts?.ready.then(schedule).catch(() => undefined);
    fonts?.addEventListener?.('loadingdone', schedule);
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      fonts?.removeEventListener?.('loadingdone', schedule);
    };
  }, [
    measured,
    coverSec,
    xrefIndex,
    footnoteDefsById,
    sliceByFlowKey,
    cover,
    distributionRows,
    revisionRows,
    backpageSettings,
    assets,
    onFlow,
    onCoverFit,
  ]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div ref={rootRef} className="pw-flow-measurer" aria-hidden="true" inert>
      {coverSec && onCoverFit && (
        <div className="pw-doc-page pw-doc-page--cover" data-cover-measure="">
          <div className="pw-doc-trim">
            <div className="pw-doc-body">
              <A4SheetContent
                sec={coverSec}
                sections={sections}
                cover={cover}
                distributionRows={distributionRows}
                revisionRows={revisionRows}
                backpageSettings={backpageSettings}
                assets={assets}
              />
            </div>
          </div>
        </div>
      )}
      {measured.map((page) => (
        <div
          key={page.pageKey}
          className="pw-doc-page pw-doc-page--main"
          data-flow-key={page.flowKey}
          data-flow-kind={page.slice.kind === 'prose' ? 'prose' : 'default'}
        >
          <div className="pw-doc-body">
            <A4SheetContent
              sec={page.sec}
              sections={sections}
              cover={cover}
              distributionRows={distributionRows}
              revisionRows={revisionRows}
              backpageSettings={backpageSettings}
              assets={assets}
              pageSlice={page.slice}
              pageKey={page.pageKey}
              expandedPages={basePages}
              xrefIndex={xrefIndex}
              trackLines
            />
          </div>
        </div>
      ))}
      {footnoteDefsById.size > 0 && (
        // Page-foot footnote height probes (issue #184): the exact `.pw-doc-fnarea` /
        // `renderFootnoteFooterNodes` markup the real footer uses, one per document
        // footnote id plus one empty rule probe, measured by `measureFootnoteHeights`.
        <div data-fn-measure-root style={{ width: '170mm' }}>
          <div className="pw-doc-fnarea" data-fn-rule-probe="" />
          {[...footnoteDefsById.keys()].map((id) => (
            <div className="pw-doc-fnarea" data-fn-id={id} key={id}>
              {renderFootnoteFooterNodes([id], footnoteDefsById, { xrefIndex })}
            </div>
          ))}
        </div>
      )}
    </div>,
    document.body
  );
}
