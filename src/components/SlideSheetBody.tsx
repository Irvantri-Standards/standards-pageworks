import React from 'react';
import { PresentationDraft, SlideItem } from '../types/pageworks';
import { parseSlideComparisonTable } from '../utils/markdownInline';

export function SlideSheetBody({
  slide,
  deck,
}: {
  slide: SlideItem;
  deck: PresentationDraft;
}) {
  const lines = slide.body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (slide.layout === 'Title Cover') {
    return (
      <div className="flex-1 flex flex-col justify-center gap-space-4">
        <span className="font-code text-code-md text-light-primary uppercase tracking-wider">
          {deck.code} · {deck.version}
        </span>
        <h2 className="font-headline text-[42px] leading-[48px] font-extrabold tracking-tight text-light-deep text-balance">
          {slide.title || 'Untitled slide'}
        </h2>
        {lines.length > 0 && (
          <p className="text-[20px] leading-[30px] text-text-muted max-w-[740px]">
            {lines.join(' ')}
          </p>
        )}
        <div className="pt-space-4 flex items-center gap-space-6 text-body-md text-text-muted font-code">
          <span>Owner: {deck.owner || 'Unassigned'}</span>
          <span>Issue date: {deck.date}</span>
          <span>Status: {deck.status}</span>
        </div>
      </div>
    );
  }

  if (slide.layout === 'Metric Grid') {
    const metrics = lines.slice(0, 6).map((l) => {
      const parts = l.split('|').map((p) => p.trim());
      return {
        value: parts[0] || '—',
        label: parts.slice(1).join(' · ') || 'Metric',
      };
    });
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        <div className="grid grid-cols-2 gap-space-4 flex-1 content-start">
          {metrics.map((m, idx) => (
            <div
              key={idx}
              className="p-space-5 bg-light-surface-muted border border-border-subtle rounded-md border-t-[3px] border-t-light-primary flex flex-col gap-space-1"
            >
              <span className="font-headline text-headline-kpi text-light-primary tabular-nums">
                {m.value}
              </span>
              <span className="text-body-lg text-light-on-surface">{m.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slide.layout === 'Two-Column Split') {
    const mid = Math.ceil(lines.length / 2);
    const left = lines.slice(0, mid);
    const right = lines.slice(mid);
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        <div className="grid grid-cols-2 gap-space-6 flex-1">
          <div className="p-space-5 bg-light-surface-muted border border-border-subtle rounded-md flex flex-col gap-space-2">
            {left.map((l, i) => (
              <p key={i} className="text-body-lg text-light-on-surface">
                {l.replace(/^[-*]\s+/, '• ')}
              </p>
            ))}
          </div>
          <div className="p-space-5 bg-light-informative-bg border border-light-primary/20 rounded-md flex flex-col gap-space-2">
            {right.map((l, i) => (
              <p key={i} className="text-body-lg text-light-on-surface">
                {l.replace(/^[-*]\s+/, '• ')}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (slide.layout === 'Comparison Table') {
    const parsed = parseSlideComparisonTable(lines);
    const isTwoCol = (parsed?.headers.length ?? 0) === 2;
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        {parsed && (
          <div className="border border-border-subtle rounded-md overflow-hidden">
            <table className="w-full border-collapse text-body-lg">
              <thead>
                <tr className="bg-light-surface-muted text-light-deep font-semibold">
                  {parsed.headers.map((header, cIdx) => (
                    <th
                      key={cIdx}
                      scope="col"
                      className={`px-space-5 py-space-3 ${
                        isTwoCol && cIdx === 1 ? 'text-right' : 'text-left'
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsed.rows.map((cells, rIdx) => (
                  <tr key={rIdx} className="border-t border-border-subtle text-light-on-surface">
                    {cells.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-space-5 py-space-3 align-top ${
                          isTwoCol && cIdx === 1
                            ? 'font-code text-code-md text-right tabular-nums'
                            : 'text-left'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (slide.layout === 'Process Timeline') {
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        <div className="flex flex-col gap-space-3">
          {lines.map((l, idx) => (
            <div
              key={idx}
              className="flex items-start gap-space-4 p-space-4 bg-light-surface-muted border border-border-subtle rounded-md"
            >
              <span className="w-8 h-8 rounded-sm bg-light-primary text-light-on-primary font-code text-code-md inline-flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <p className="text-body-lg text-light-on-surface pt-0.5">
                {l.replace(/^\d+[.)]\s*/, '')}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slide.layout === 'Closing Sign-off') {
    return (
      <div className="flex-1 flex flex-col justify-between gap-space-6">
        <div className="flex flex-col gap-space-4">
          <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
          {lines.map((l, idx) => (
            <p key={idx} className="text-body-lg text-light-on-surface">
              {l}
            </p>
          ))}
        </div>
        <div className="p-space-5 bg-light-surface-muted border border-border-subtle rounded-md grid grid-cols-3 gap-space-4 text-body-md">
          <div>
            <span className="text-label-sm text-text-muted block uppercase">Identifier</span>
            <span className="font-code text-code-md text-light-deep">{deck.code}</span>
          </div>
          <div>
            <span className="text-label-sm text-text-muted block uppercase">Owner</span>
            <span>{deck.owner || '—'}</span>
          </div>
          <div>
            <span className="text-label-sm text-text-muted block uppercase">Status</span>
            <span>{deck.status}</span>
          </div>
        </div>
      </div>
    );
  }

  // Executive Summary (default)
  return (
    <div className="flex-1 flex flex-col gap-space-5">
      <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
      <div className="p-space-5 bg-light-informative-bg border border-light-primary/25 rounded-md flex flex-col gap-space-3">
        {lines.map((l, idx) => (
          <p key={idx} className="text-body-lg text-light-on-surface">
            {l.replace(/^[-*]\s+/, '• ')}
          </p>
        ))}
      </div>
    </div>
  );
}

