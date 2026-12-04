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
import { buildCrossReferenceIndex } from '../utils/crossReferences';
import { getPageRole, MAIN_BODY_HEIGHT_MM, MAIN_BODY_WIDTH_MM } from '../utils/documentFrame';
import { FLOW_TOLERANCE_MM, FlowUnit, layoutFlow } from '../utils/flowLayout';
import { DocumentFlow, expandSectionsToA4Pages, SliceFlow } from '../utils/markdownTable';
import { A4SheetContent } from './A4SheetContent';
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

function collectFlowUnits(body: HTMLElement, mmPerPx: number): FlowUnit[] {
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
    add(el, unit === 'keep' ? { keepWithNext: true } : {});
  }
  return units;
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

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;

    const measure = () => {
      const flow = new Map<string, SliceFlow>();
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
        const result = layoutFlow(collectFlowUnits(body, mmPerPx), MAIN_BODY_HEIGHT_MM);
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
  }, [measured, coverSec, xrefIndex, cover, distributionRows, revisionRows, backpageSettings, assets, onFlow, onCoverFit]);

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
    </div>,
    document.body
  );
}
