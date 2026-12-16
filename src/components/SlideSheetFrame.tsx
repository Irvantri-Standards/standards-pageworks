import { memo, type CSSProperties } from 'react';
import { PresentationDraft, SlideItem } from '../types/pageworks';
import { getCopyrightLine } from '../utils/documentFrame';
import { formatSlideLayoutLabel } from '../utils/nomenclature';
import { ParentLockup } from './Icons';
import { SlideSheetBody } from './SlideSheetBody';

interface SlideSheetFrameProps {
  slide: SlideItem;
  deck: PresentationDraft;
  totalSlides: number;
  className?: string;
  style?: CSSProperties;
  measureId?: string;
}

function areSlideSheetFramePropsEqual(prev: SlideSheetFrameProps, next: SlideSheetFrameProps): boolean {
  if (
    prev.totalSlides !== next.totalSlides ||
    prev.measureId !== next.measureId ||
    prev.className !== next.className ||
    prev.style?.transform !== next.style?.transform
  ) {
    return false;
  }
  if (
    prev.deck.code !== next.deck.code ||
    prev.deck.version !== next.deck.version ||
    prev.deck.owner !== next.deck.owner ||
    prev.deck.date !== next.deck.date ||
    prev.deck.status !== next.deck.status
  ) {
    return false;
  }
  if (prev.slide === next.slide) return true;
  return (
    prev.slide.id === next.slide.id &&
    prev.slide.num === next.slide.num &&
    prev.slide.layout === next.slide.layout &&
    prev.slide.title === next.slide.title &&
    prev.slide.body === next.slide.body &&
    prev.slide.footerNote === next.slide.footerNote
  );
}

/**
 * Shared 16:9 slide frame (960 × 540 px) used by the live preview rail,
 * the off-screen overflow measurer (E04 §5.2.3), and the print export target
 * so all three render identical geometry, vector Parent-Endorsed Lockup
 * (AST-B01-03, B01 §5.2.1 / E04 §5.2.2), and closing-slide copyright (A03 §5.6.1).
 */
function SlideSheetFrameImpl({
  slide,
  deck,
  totalSlides,
  className = '',
  style,
  measureId,
}: SlideSheetFrameProps) {
  const codeLabel = deck.code.trim() || '—';
  const isClosing = slide.layout === 'Closing Sign-off';
  const footerLeft = isClosing
    ? getCopyrightLine(deck.date)
    : slide.footerNote || deck.owner || 'Irvantri Standards';

  return (
    <article
      style={style}
      data-slide-measure-id={measureId}
      className={`slide-sheet bg-light-surface text-light-on-surface p-10 flex flex-col gap-space-5 overflow-hidden ${className}`}
    >
      <header className="shrink-0 flex items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle">
        <ParentLockup className="h-9 w-auto block shrink-0" />
        <span className="font-code text-code-md text-text-muted tabular-nums min-w-0 truncate text-right">
          {codeLabel} · {formatSlideLayoutLabel(slide.layout)}
        </span>
      </header>

      <div data-slide-body className="flex-1 min-h-0 flex flex-col overflow-hidden">
        <SlideSheetBody slide={slide} deck={deck} />
      </div>

      <footer className="shrink-0 pt-space-3 border-t border-border-subtle flex items-center justify-between gap-space-4 text-text-muted">
        <span className="text-label-sm truncate">{footerLeft}</span>
        <span className="font-code text-code-md tabular-nums shrink-0">
          Slide {slide.num} of {totalSlides}
        </span>
      </footer>
    </article>
  );
}

export const SlideSheetFrame = memo(SlideSheetFrameImpl, areSlideSheetFramePropsEqual);
