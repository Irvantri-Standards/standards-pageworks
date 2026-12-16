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
import {
  computeCoverFingerprint,
  computeFootnoteDefsFingerprint,
  computeSheetFingerprint,
} from '../utils/flowCache';
import {
  findParagraphSplit,
  FLOW_TOLERANCE_MM,
  FlowUnit,
  layoutFlowWithFootnotes,
  ParagraphSplitResult,
} from '../utils/flowLayout';
import { extractFootnoteDefinitions } from '../utils/footnotes';
import {
  DocumentFlow,
  expandSectionsToA4Pages,
  SliceFlow,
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

const EMPTY_SLICE_FLOW: SliceFlow = { breaks: [], overflowPages: [] };
const EMPTY_HEIGHT_MAP: ReadonlyMap<string, number> = new Map();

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
 * Creates a lazy paragraph-split resolver for a plain paragraph element.
 * Only called by `layoutFlow()` when the paragraph actually overflows the current page:
 *  - calls `fullRange.getClientRects()` once (memoized across footnote retry passes);
 *  - returns `null` immediately when `lineRects.length < 4` (`findParagraphSplit` requires >= 4 lines);
 *  - runs `findParagraphSplit()` on `heightsMm` first, then executes a single `O(log W)`
 *    binary search for the one required `headCount` word boundary instead of all `L - 1` breaks.
 */
function createParagraphSplitResolver(
  el: HTMLElement,
  raw: string,
  mmPerPx: number,
  xrefIndex?: CrossReferenceIndex
): (availableMm: number) => ParagraphSplitResult | null {
  let initialized = false;
  let textNodes: Text[] = [];
  let heightsMm: number[] | null = null;
  let candidates: number[] = [];
  const offsetByHeadCount = new Map<number, number>();

  const init = () => {
    if (initialized) return;
    initialized = true;
    const text = el.textContent || '';
    textNodes = textNodesOf(el);
    if (!textNodes.length || !text.trim()) return;

    const fullRange = document.createRange();
    fullRange.selectNodeContents(el);
    const lineRects = Array.from(fullRange.getClientRects());
    if (lineRects.length < 4) return; // fewer than 4 lines can never satisfy orphans/widows: 2.

    // Candidate split offsets: right after each run of whitespace (word boundaries).
    const wsRe = /\s+/g;
    let m: RegExpExecArray | null;
    while ((m = wsRe.exec(text)) !== null) candidates.push(m.index + m[0].length);
    if (!candidates.length) return; // one unbreakable run of text.

    heightsMm = lineRects.map((r) => (r.bottom - r.top) * mmPerPx);
  };

  const rectCountAt = (offset: number): number => {
    const pos = offsetToNodePosition(textNodes, offset);
    if (!pos) return 0;
    const r = document.createRange();
    r.setStart(el, 0);
    r.setEnd(pos.node, pos.offset);
    return r.getClientRects().length;
  };

  const findRenderedOffsetForHeadCount = (headCount: number): number => {
    const cached = offsetByHeadCount.get(headCount);
    if (cached !== undefined) return cached;
    // Smallest candidate whose range already touches line `headCount` (0-based): the start
    // of that line's own content.
    let lo = 0;
    let hi = candidates.length - 1;
    let found = candidates[candidates.length - 1];
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (rectCountAt(candidates[mid]) > headCount) {
        found = candidates[mid];
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    offsetByHeadCount.set(headCount, found);
    return found;
  };

  return (availableMm: number): ParagraphSplitResult | null => {
    if (availableMm <= 0) return null;
    init();
    if (!heightsMm) return null;
    const split = findParagraphSplit(heightsMm, availableMm);
    if (!split) return null;
    const renderedOffset = findRenderedOffsetForHeadCount(split.headCount);
    return {
      sourceOffset: mapRenderedOffsetToSourceOffset(raw, renderedOffset, xrefIndex),
      headHeightMm: split.headHeightMm,
    };
  };
}

function collectFlowUnits(
  body: HTMLElement,
  origin: number,
  mmPerPx: number,
  xrefIndex?: CrossReferenceIndex
): FlowUnit[] {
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
      const r = el.getBoundingClientRect();
      const raw = el.dataset.pwRaw ?? '';
      const endLine = Number(el.dataset.pwLineEnd);
      units.push({
        line: lineOf(el),
        top: mm(r.top),
        bottom: mm(r.bottom),
        endLine,
        resolveParagraphSplit: createParagraphSplitResolver(el, raw, mmPerPx, xrefIndex),
      });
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

function serializeFlow(flow: DocumentFlow): string {
  return JSON.stringify([...flow.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

interface CachedSheetEntry {
  fingerprint: string;
  result: SliceFlow;
}

interface CachedFootnoteHeights {
  fingerprint: string;
  heightById: ReadonlyMap<string, number>;
  ruleOverheadMm: number;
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

  // Per-sheet dirty cache and persistent observer/font state so editing one section
  // skips DOM measurement for all clean sheets.
  const sheetCacheRef = useRef<Map<string, CachedSheetEntry>>(new Map());
  const dirtyKeysRef = useRef<Set<string>>(new Set());
  const footnoteCacheRef = useRef<CachedFootnoteHeights | null>(null);
  const coverCacheRef = useRef<string>('');
  const fontGenerationRef = useRef<number>(0);
  const lastGlobalWidthRef = useRef<number>(0);
  const frameRef = useRef<number>(0);
  const roRef = useRef<ResizeObserver | null>(null);
  const observedBodiesRef = useRef<Set<Element>>(new Set());
  const observedSizesRef = useRef<WeakMap<Element, { w: number; h: number }>>(new WeakMap());

  const latestRef = useRef({
    sections,
    basePages,
    measured,
    coverSec,
    cover,
    distributionRows,
    revisionRows,
    xrefIndex,
    footnoteDefsById,
    sliceByFlowKey,
    assets,
    onFlow,
    onCoverFit,
  });
  latestRef.current = {
    sections,
    basePages,
    measured,
    coverSec,
    cover,
    distributionRows,
    revisionRows,
    xrefIndex,
    footnoteDefsById,
    sliceByFlowKey,
    assets,
    onFlow,
    onCoverFit,
  };

  const measureRef = useRef<() => void>(() => {});
  measureRef.current = () => {
    const root = rootRef.current;
    if (!root) return;

    const {
      sections: curSections,
      basePages: curBasePages,
      measured: curMeasured,
      coverSec: curCoverSec,
      cover: curCover,
      distributionRows: curDistributionRows,
      revisionRows: curRevisionRows,
      xrefIndex: curXrefIndex,
      footnoteDefsById: curFootnoteDefsById,
      sliceByFlowKey: curSliceByFlowKey,
      assets: curAssets,
      onFlow: curOnFlow,
      onCoverFit: curOnCoverFit,
    } = latestRef.current;

    const fontGeneration = fontGenerationRef.current;
    const sheetCache = sheetCacheRef.current;
    const dirtyKeys = dirtyKeysRef.current;

    // 1. Footnote heights (cached unless footnote definitions, xrefs inside them, font, or width changed).
    let footnoteHeightById: ReadonlyMap<string, number> = EMPTY_HEIGHT_MAP;
    let footnoteRuleOverheadMm = 0;
    if (curFootnoteDefsById.size > 0) {
      const fnFp = computeFootnoteDefsFingerprint(
        curFootnoteDefsById,
        curXrefIndex,
        fontGeneration,
        lastGlobalWidthRef.current
      );
      if (footnoteCacheRef.current && footnoteCacheRef.current.fingerprint === fnFp) {
        footnoteHeightById = footnoteCacheRef.current.heightById;
        footnoteRuleOverheadMm = footnoteCacheRef.current.ruleOverheadMm;
      } else {
        const measuredFn = measureFootnoteHeights(root);
        footnoteHeightById = measuredFn.heightById;
        footnoteRuleOverheadMm = measuredFn.ruleOverheadMm;
        footnoteCacheRef.current = {
          fingerprint: fnFp,
          heightById: footnoteHeightById,
          ruleOverheadMm: footnoteRuleOverheadMm,
        };
      }
    } else {
      footnoteCacheRef.current = null;
    }

    // 2. Prune removed sheets from cache.
    const activeKeys = new Set<string>(curMeasured.map((p) => p.flowKey));
    for (const cachedKey of Array.from(sheetCache.keys())) {
      if (!activeKeys.has(cachedKey)) sheetCache.delete(cachedKey);
    }
    for (const dirtyKey of Array.from(dirtyKeys)) {
      if (!activeKeys.has(dirtyKey)) dirtyKeys.delete(dirtyKey);
    }

    // 3. Compute fingerprints and identify dirty sheets.
    const computeFingerprints = (widthPx: number) => {
      const map = new Map<string, string>();
      for (const page of curMeasured) {
        map.set(
          page.flowKey,
          computeSheetFingerprint({
            page,
            sections: curSections,
            basePages: curBasePages,
            distributionRows: curDistributionRows,
            revisionRows: curRevisionRows,
            xrefIndex: curXrefIndex,
            footnoteDefsById: curFootnoteDefsById,
            footnoteHeightById,
            footnoteRuleOverheadMm,
            assets: curAssets,
            fontGeneration,
            globalWidthPx: widthPx,
          })
        );
      }
      return map;
    };

    let fingerprints = computeFingerprints(lastGlobalWidthRef.current);
    const keysToMeasure: string[] = [];
    for (const page of curMeasured) {
      const key = page.flowKey;
      const fp = fingerprints.get(key)!;
      const cached = sheetCache.get(key);
      if (dirtyKeys.has(key) || !cached || cached.fingerprint !== fp) {
        keysToMeasure.push(key);
      }
    }

    // 4. Measure only dirty sheets.
    if (keysToMeasure.length > 0) {
      const sheetByKey = new Map<string, HTMLElement>();
      root.querySelectorAll<HTMLElement>('[data-flow-key]').forEach((sheet) => {
        const k = sheet.dataset.flowKey;
        if (k) sheetByKey.set(k, sheet);
      });

      let widthInvalidatedAll = false;
      for (const key of keysToMeasure) {
        const sheet = sheetByKey.get(key);
        const body = sheet?.querySelector<HTMLElement>('.pw-doc-body');
        if (!sheet || !body) continue;
        const rect = body.getBoundingClientRect();
        if (rect.width === 0) continue;

        if (lastGlobalWidthRef.current === 0) {
          lastGlobalWidthRef.current = rect.width;
          fingerprints = computeFingerprints(rect.width);
        } else if (Math.abs(rect.width - lastGlobalWidthRef.current) > 0.5) {
          lastGlobalWidthRef.current = rect.width;
          sheetCache.clear();
          footnoteCacheRef.current = null;
          coverCacheRef.current = '';
          widthInvalidatedAll = true;
          break;
        }

        // Correct for any transform on an ancestor: the column is 170 mm wide by definition.
        const mmPerPx = MAIN_BODY_WIDTH_MM / rect.width;
        let result: SliceFlow;
        if (sheet.dataset.flowKind !== 'prose') {
          result =
            rect.height * mmPerPx > MAIN_BODY_HEIGHT_MM + FLOW_TOLERANCE_MM
              ? { breaks: [], overflowPages: [0] }
              : EMPTY_SLICE_FLOW;
        } else {
          const units = collectFlowUnits(body, rect.top, mmPerPx, curXrefIndex);
          const slice = curSliceByFlowKey.get(key);
          result = layoutFlowWithFootnotes(
            units,
            slice?.kind === 'prose' ? slice : undefined,
            curFootnoteDefsById,
            footnoteHeightById,
            footnoteRuleOverheadMm
          );
        }
        sheetCache.set(key, { fingerprint: fingerprints.get(key)!, result });
        dirtyKeys.delete(key);
      }

      if (widthInvalidatedAll) {
        measureRef.current();
        return;
      }
    }

    // 5. Assemble DocumentFlow from cached + freshly measured results.
    const flow = new Map<string, SliceFlow>();
    for (const page of curMeasured) {
      const entry = sheetCache.get(page.flowKey);
      if (entry && (entry.result.breaks.length || entry.result.overflowPages.length)) {
        flow.set(page.flowKey, entry.result);
      }
    }

    // 6. Cover fit check (cached unless cover inputs, font, or width changed).
    const coverPage = root.querySelector<HTMLElement>('[data-cover-measure]');
    if (coverPage && curCoverSec && curOnCoverFit) {
      const coverFp = computeCoverFingerprint(
        curCoverSec.id,
        curCover,
        fontGeneration,
        lastGlobalWidthRef.current
      );
      if (coverCacheRef.current !== coverFp) {
        coverCacheRef.current = coverFp;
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
          curOnCoverFit(fit);
        }
      }
    }

    const serialized = serializeFlow(flow);
    if (serialized !== lastSent.current) {
      lastSent.current = serialized;
      curOnFlow(flow);
    }
  };

  const scheduleRef = useRef<() => void>(() => {});
  scheduleRef.current = () => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => measureRef.current());
  };

  // Mount-only ResizeObserver + font-load invalidation so edits never churn observers
  // or trigger duplicate `fonts.ready` passes.
  useEffect(() => {
    let active = true;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver((entries) => {
            if (!active) return;
            let shouldSchedule = false;
            let widthChanged = false;
            for (const entry of entries) {
              const el = entry.target;
              const w = entry.contentRect.width;
              const h = entry.contentRect.height;
              const prev = observedSizesRef.current.get(el);
              observedSizesRef.current.set(el, { w, h });
              if (!prev) continue; // initial observation callback
              if (Math.abs(w - prev.w) > 0.5) {
                widthChanged = true;
                shouldSchedule = true;
              } else if (Math.abs(h - prev.h) > 0.5) {
                const sheet = (el as HTMLElement).closest<HTMLElement>('[data-flow-key]');
                if (sheet?.dataset.flowKey) {
                  dirtyKeysRef.current.add(sheet.dataset.flowKey);
                  shouldSchedule = true;
                }
              }
            }
            if (widthChanged) {
              sheetCacheRef.current.clear();
              footnoteCacheRef.current = null;
              coverCacheRef.current = '';
              lastGlobalWidthRef.current = 0;
            }
            if (shouldSchedule) {
              scheduleRef.current();
            }
          })
        : null;
    roRef.current = ro;

    const invalidateAllForFonts = () => {
      if (!active) return;
      fontGenerationRef.current += 1;
      sheetCacheRef.current.clear();
      footnoteCacheRef.current = null;
      coverCacheRef.current = '';
      scheduleRef.current();
    };

    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    fonts?.ready.then(invalidateAllForFonts).catch(() => undefined);
    fonts?.addEventListener?.('loadingdone', invalidateAllForFonts);

    return () => {
      active = false;
      cancelAnimationFrame(frameRef.current);
      ro?.disconnect();
      roRef.current = null;
      observedBodiesRef.current.clear();
      fonts?.removeEventListener?.('loadingdone', invalidateAllForFonts);
    };
  }, []);

  // Sync ResizeObserver targets incrementally and schedule a measurement pass.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = roRef.current;
    if (ro) {
      const currentBodies = new Set<Element>(root.querySelectorAll('.pw-doc-body'));
      for (const el of Array.from(observedBodiesRef.current)) {
        if (!currentBodies.has(el)) {
          ro.unobserve(el);
          observedBodiesRef.current.delete(el);
        }
      }
      for (const el of currentBodies) {
        if (!observedBodiesRef.current.has(el)) {
          ro.observe(el);
          observedBodiesRef.current.add(el);
        }
      }
    }
    scheduleRef.current();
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
