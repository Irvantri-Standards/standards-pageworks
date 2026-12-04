import React, { useEffect, useRef, useState } from 'react';
import {
  BackpageSettings,
  ConfirmDialogConfig,
  ContentsSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  RevisionRow,
} from '../types/pageworks';
import { DocumentCoverPanel } from './DocumentCoverPanel';
import {
  buildClauseSnippet,
  buildSignoffSnippet,
  buildXrefSnippet,
  XrefTargetOption,
} from '../utils/snippets';
import {
  buildFigureMarkdown,
  deriveAltFromFilename,
  estimateBase64DataUriChars,
  extractInlineFiguresFromMarkdown,
  MAX_FIGURE_IMAGES,
  registerFigureAsset,
  validateFigureFile,
} from '../utils/figures';
import { buildInsertAssetMarkdown, DocumentAssetEntry } from '../utils/figureAssets';
import { checkLocalStorageBudgetForChars } from '../utils/storage';
import {
  applyDiagramPreset,
  encodeSvgDataUri,
  summarizeDiagramSvgIssues,
} from '../utils/diagramSvg';
import { AssetPickerPopover } from './AssetPickerPopover';
import {
  BackpageSettingsPanel,
  ContentsSettingsPanel,
  DistributionListPanel,
  RevisionHistoryPanel,
} from './DocumentStructuredPanels';
import {
  AdjustmentsHorizontalIcon,
  InformationCircleIcon,
  LinkIcon,
  NumberedListIcon,
  PencilIcon,
  PhotoIcon,
  PlusIcon,
  TableCellsIcon,
} from './Icons';

interface DocumentSectionPanelsProps {
  activeSection: DocumentSection;
  cover: DocumentCover;
  onChangeCover: (next: DocumentCover) => void;
  missingApprover: boolean;
  distributionRows: DistributionRow[];
  onChangeDistributionRows: (rows: DistributionRow[]) => void;
  distIncludePdf: boolean;
  onToggleDistIncludePdf: (checked: boolean) => void;
  revisionRows: RevisionRow[];
  onChangeRevisionRows: (rows: RevisionRow[]) => void;
  revIncludePdf: boolean;
  onToggleRevIncludePdf: (checked: boolean) => void;
  contentsSettings: ContentsSettings;
  onChangeContentsSettings: (next: ContentsSettings) => void;
  backpageSettings: BackpageSettings;
  onChangeBackpageSettings: (next: BackpageSettings) => void;
  assets?: FigureAssetMap;
  assetEntries?: DocumentAssetEntry[];
  onChangeProseBody: (body: string, nextAssets?: FigureAssetMap) => void;
  showLineNumbers: boolean;
  autoWrap: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
  /** Anchors a cross-reference can point at (E05 §5.7.2). */
  xrefTargets: XrefTargetOption[];
}

const SLASH_SNIPPETS: Record<string, string> = {
  table:
    'Table: Table caption {#tbl-ref}\n\n| Column A | Column B |\n| :--- | ---: |\n| Item | Value |\n\nSource: Internal register.',
  landscapeTable:
    'Table: Wide control matrix {#tbl-matrix} {landscape}\n\n| ID | Control | Domain | Owner | Cadence | Target | Status |\n| :--- | :--- | :--- | :--- | :--- | ---: | :--- |\n| C-01 | Access review | Security | InfoSec | Quarterly | 5 d | Active |\n| C-02 | Backup restore | Ops | Platform | Monthly | 4 h | Active |\n\nSource: Internal control register.',
  callout: '> [!NOTE]\n> Add important guidance here.',
};

export function DocumentSectionPanels({
  activeSection,
  cover,
  onChangeCover,
  missingApprover,
  distributionRows,
  onChangeDistributionRows,
  distIncludePdf,
  onToggleDistIncludePdf,
  revisionRows,
  onChangeRevisionRows,
  revIncludePdf,
  onToggleRevIncludePdf,
  contentsSettings,
  onChangeContentsSettings,
  backpageSettings,
  onChangeBackpageSettings,
  assets,
  assetEntries = [],
  onChangeProseBody,
  showLineNumbers,
  autoWrap,
  textareaRef,
  onRequestConfirm,
  xrefTargets,
}: DocumentSectionPanelsProps) {
  const [slashSubView, setSlashSubView] = useState<'root' | 'xref' | 'figure' | 'diagram'>('root');
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashMode, setSlashMode] = useState<'gutter' | 'slash'>('gutter');
  const [slashCharIndex, setSlashCharIndex] = useState(-1);
  useEffect(() => {
    if (!slashOpen) setSlashSubView('root');
  }, [slashOpen]);
  const [slashBtnTop, setSlashBtnTop] = useState(0);
  const [slashMenuPos, setSlashMenuPos] = useState({ top: 32, left: 0 });
  const [showSlashBtn, setShowSlashBtn] = useState(false);
  const [lineHeights, setLineHeights] = useState<number[]>([]);
  const [isDraggingFigure, setIsDraggingFigure] = useState(false);
  const [figureError, setFigureError] = useState<string | null>(null);
  const figureInputRef = useRef<HTMLInputElement>(null);
  const diagramInputRef = useRef<HTMLInputElement>(null);
  const [diagramNotice, setDiagramNotice] = useState<string | null>(null);

  const bodyWrapRef = useRef<HTMLDivElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const slashMenuRef = useRef<HTMLDivElement>(null);
  const slashBtnRef = useRef<HTMLButtonElement>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const isPointerInEditorRef = useRef(false);
  const hoveredLineIdxRef = useRef(0);

  const updateLineMetrics = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (!mirrorRef.current) {
      const m = document.createElement('div');
      m.setAttribute('aria-hidden', 'true');
      m.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;overflow-wrap:break-word;word-wrap:break-word;';
      document.body.appendChild(m);
      mirrorRef.current = m;
    }
    const mirror = mirrorRef.current;
    const cs = getComputedStyle(ta);
    const lh = parseFloat(cs.lineHeight) || 26;
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.fontWeight = cs.fontWeight;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.letterSpacing = cs.letterSpacing;
    mirror.style.whiteSpace = autoWrap ? 'pre-wrap' : 'pre';

    if (showLineNumbers) {
      const lines = ta.value.split('\n');
      const heights = lines.map((lineText) => {
        mirror.textContent = lineText.length ? lineText : ' ';
        return Math.max(lh, Math.round(mirror.getBoundingClientRect().height));
      });
      setLineHeights(heights);
    }
  };

  useEffect(() => {
    if (activeSection.type !== 'prose') return;
    updateLineMetrics();
  }, [activeSection.body, activeSection.type, showLineNumbers, autoWrap]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateLineMetrics());
    ro.observe(ta);
    return () => ro.disconnect();
  }, [activeSection.type, showLineNumbers, autoWrap]);

  useEffect(() => {
    return () => {
      if (mirrorRef.current) {
        mirrorRef.current.remove();
        mirrorRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!slashOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        slashMenuRef.current &&
        !slashMenuRef.current.contains(e.target as Node) &&
        slashBtnRef.current &&
        !slashBtnRef.current.contains(e.target as Node)
      ) {
        setSlashOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSlashOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [slashOpen]);

  const getCursorYOffset = () => {
    const ta = textareaRef.current;
    if (!ta || !mirrorRef.current) return 0;
    const cs = getComputedStyle(ta);
    const lh = parseFloat(cs.lineHeight) || 26;
    const mirror = mirrorRef.current;
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.whiteSpace = autoWrap ? 'pre-wrap' : 'pre';

    const beforeText = ta.value.slice(0, ta.selectionStart || 0);
    const parts = beforeText.split('\n');
    let yOffset = 0;
    for (let i = 0; i < parts.length - 1; i++) {
      mirror.textContent = parts[i].length ? parts[i] : ' ';
      yOffset += Math.max(lh, Math.round(mirror.getBoundingClientRect().height));
    }
    const curPrefix = parts[parts.length - 1];
    if (curPrefix.length) {
      mirror.textContent = curPrefix;
      const prefixH = Math.max(lh, Math.round(mirror.getBoundingClientRect().height));
      yOffset += Math.max(0, prefixH - lh);
    }
    return yOffset;
  };

  const getCursorXOffset = (charPos: number) => {
    const ta = textareaRef.current;
    if (!ta || !mirrorRef.current) return 0;
    const mirror = mirrorRef.current;
    const beforeText = ta.value.slice(0, charPos);
    const lastLine = beforeText.split('\n').pop() || '';
    mirror.textContent = lastLine;
    const probe = document.createElement('span');
    probe.textContent = '\u200b';
    mirror.appendChild(probe);
    const x = probe.offsetLeft;
    mirror.textContent = '';
    return x;
  };

  const updateActiveLineTrigger = () => {
    const ta = textareaRef.current;
    if (!ta || slashOpen) return;
    const isFocused = document.activeElement === ta;
    if (!isPointerInEditorRef.current && !isFocused) {
      setShowSlashBtn(false);
      return;
    }
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
    const topPx = isPointerInEditorRef.current
      ? Math.max(0, hoveredLineIdxRef.current * lh - ta.scrollTop)
      : Math.max(0, getCursorYOffset() - ta.scrollTop);
    setSlashBtnTop(topPx);
    setSlashMenuPos((prev) => ({ ...prev, top: topPx + 32 }));
    setShowSlashBtn(true);
  };

  const resolveSnippet = (key: string, xrefTarget?: string): string => {
    if (key === 'clause') return buildClauseSnippet(activeSection);
    if (key === 'signoff') return buildSignoffSnippet(new Date().toISOString().slice(0, 10));
    if (key === 'xref') return xrefTarget ? buildXrefSnippet(xrefTarget) : '';
    return SLASH_SNIPPETS[key] || '';
  };

  const insertSlashSnippet = (key: string, xrefTarget?: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const snippet = resolveSnippet(key, xrefTarget);
    if (!snippet) return;
    setSlashSubView('root');
    let nextValue = ta.value;
    let nextCursorPos = ta.value.length;

    if (
      slashMode === 'slash' &&
      slashCharIndex >= 0 &&
      ta.value[slashCharIndex] === '/'
    ) {
      const before = ta.value.slice(0, slashCharIndex);
      const after = ta.value.slice(slashCharIndex + 1);
      if (key === 'xref') {
        nextValue = before + snippet + after;
        nextCursorPos = before.length + snippet.length;
      } else {
        const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
        const suffix = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
        nextValue = before + prefix + snippet + suffix + after;
        nextCursorPos = before.length + prefix.length + snippet.length;
      }
    } else {
      const pos = ta.selectionEnd || ta.value.length;
      const before = ta.value.slice(0, pos);
      const after = ta.value.slice(pos);
      const insertText = (before && !before.endsWith('\n') ? '\n' : '') + snippet;
      nextValue = before + insertText + after;
      nextCursorPos = before.length + insertText.length;
    }

    onChangeProseBody(nextValue);
    setSlashOpen(false);
    setSlashCharIndex(-1);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(nextCursorPos, nextCursorPos);
    });
  };

  const insertRawMarkdownBlock = (snippet: string, nextAssets?: FigureAssetMap) => {
    const ta = textareaRef.current;
    if (!ta) {
      const prev = activeSection.body || '';
      onChangeProseBody(prev ? `${prev}\n\n${snippet}` : snippet, nextAssets);
      return;
    }
    let nextValue = ta.value;
    let nextCursorPos = ta.value.length;
    if (
      slashMode === 'slash' &&
      slashCharIndex >= 0 &&
      ta.value[slashCharIndex] === '/'
    ) {
      const before = ta.value.slice(0, slashCharIndex);
      const after = ta.value.slice(slashCharIndex + 1);
      const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
      const suffix = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
      nextValue = before + prefix + snippet + suffix + after;
      nextCursorPos = before.length + prefix.length + snippet.length;
    } else {
      const pos = ta.selectionEnd || ta.value.length;
      const before = ta.value.slice(0, pos);
      const after = ta.value.slice(pos);
      const insertText = (before && !before.endsWith('\n') ? '\n\n' : '') + snippet;
      nextValue = before + insertText + after;
      nextCursorPos = before.length + insertText.length;
    }
    onChangeProseBody(nextValue, nextAssets);
    setSlashOpen(false);
    setSlashCharIndex(-1);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(nextCursorPos, nextCursorPos);
    });
  };

  const handleEmbedFigureFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setFigureError(null);
    if (files.length > MAX_FIGURE_IMAGES) {
      setFigureError(
        `Select or drop at most ${MAX_FIGURE_IMAGES} images per figure (E05 §5.6.3 side-by-side limit).`
      );
      return;
    }
    let totalEstimatedChars = 0;
    for (const file of files) {
      const check = validateFigureFile(file);
      if (!check.ok) {
        setFigureError(check.error || 'Unsupported figure file.');
        return;
      }
      totalEstimatedChars += estimateBase64DataUriChars(file.size);
    }
    // Active formal draft is stored in both DRAFT_KEY and LIBRARY_KEY.
    const budgetCheck = checkLocalStorageBudgetForChars(totalEstimatedChars * 2);
    if (!budgetCheck.ok) {
      setFigureError(budgetCheck.error || 'Not enough offline browser storage to embed image.');
      return;
    }
    try {
      const readFile = (f: File) =>
        new Promise<{ name: string; alt: string; dataUri: string }>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              name: f.name,
              alt: deriveAltFromFilename(f.name),
              dataUri: String(reader.result || ''),
            });
          reader.onerror = () => reject(new Error(`Could not read "${f.name}".`));
          reader.readAsDataURL(f);
        });
      const encoded = await Promise.all(files.map(readFile));
      let nextAssets = assets;
      const refs = encoded.map((item) => {
        const reg = registerFigureAsset({
          name: item.name,
          alt: item.alt,
          dataUri: item.dataUri,
          assets: nextAssets,
        });
        nextAssets = reg.assets;
        return { alt: item.alt, dataUri: reg.ref };
      });
      const md = buildFigureMarkdown(refs);
      insertRawMarkdownBlock(md, nextAssets);
    } catch {
      setFigureError('Could not read the selected image file. Please try again.');
    }
  };

  // E05 §5.6.4 / B05 §5.2.1: optional normative diagram preset for an uploaded SVG.
  const handleEmbedDiagramPreset = async (file: File) => {
    setFigureError(null);
    setDiagramNotice(null);
    const lowerName = (file.name || '').toLowerCase();
    if (!lowerName.endsWith('.svg') && file.type !== 'image/svg+xml') {
      setFigureError(`"${file.name}" is not an SVG. The diagram preset applies to vector SVG files only (E05 §5.6.4).`);
      return;
    }
    const check = validateFigureFile(file);
    if (!check.ok) {
      setFigureError(check.error || 'Unsupported diagram file.');
      return;
    }
    try {
      const text = await file.text();
      const preset = applyDiagramPreset(text);
      if (!preset.svg) {
        setFigureError(
          `"${file.name}" is not a usable SVG (${summarizeDiagramSvgIssues(preset.issues) || 'no SVG root element'}).`
        );
        return;
      }
      const dataUri = encodeSvgDataUri(preset.svg);
      const budgetCheck = checkLocalStorageBudgetForChars(dataUri.length * 2);
      if (!budgetCheck.ok) {
        setFigureError(budgetCheck.error || 'Not enough offline browser storage to embed diagram.');
        return;
      }
      const alt = deriveAltFromFilename(file.name);
      const reg = registerFigureAsset({
        name: file.name,
        alt,
        dataUri,
        assets,
      });
      const md = buildFigureMarkdown([{ alt, dataUri: reg.ref }]);
      insertRawMarkdownBlock(md, reg.assets);
      if (preset.issues.length > 0) {
        setDiagramNotice(
          `Diagram preset applied to "${file.name}". Removed ${summarizeDiagramSvgIssues(preset.issues)} (E05 §5.6.4); review the figure in the preview.`
        );
      }
    } catch {
      setFigureError(`Could not read "${file.name}". Please try again.`);
    }
  };

  if (activeSection.type === 'form') {
    return (
      <DocumentCoverPanel
        cover={cover}
        onChangeCover={onChangeCover}
        missingApprover={missingApprover}
        issues={activeSection.checkItems}
      />
    );
  }

  if (activeSection.type === 'distribution') {
    return (
      <DistributionListPanel
        distributionRows={distributionRows}
        onChangeDistributionRows={onChangeDistributionRows}
        distIncludePdf={distIncludePdf}
        onToggleDistIncludePdf={onToggleDistIncludePdf}
        onRequestConfirm={onRequestConfirm}
      />
    );
  }

  if (activeSection.type === 'auto') {
    return (
      <ContentsSettingsPanel
        contentsSettings={contentsSettings}
        onChangeContentsSettings={onChangeContentsSettings}
      />
    );
  }

  if (activeSection.type === 'revisions') {
    return (
      <RevisionHistoryPanel
        cover={cover}
        revisionRows={revisionRows}
        onChangeRevisionRows={onChangeRevisionRows}
        revIncludePdf={revIncludePdf}
        onToggleRevIncludePdf={onToggleRevIncludePdf}
        onRequestConfirm={onRequestConfirm}
      />
    );
  }

  if (activeSection.type === 'backpage') {
    return (
      <BackpageSettingsPanel
        backpageSettings={backpageSettings}
        onChangeBackpageSettings={onChangeBackpageSettings}
      />
    );
  }

  // Default: Prose Markdown Editor
  return (
    <div id="prose-editor-panel" className="relative flex-1 min-h-0 flex flex-col gap-space-4">
      {figureError && (
        <div
          role="alert"
          className="px-space-3 py-space-2 bg-light-danger-bg dark:bg-dark-danger-bg border border-status-danger/25 rounded-sm flex items-center justify-between gap-space-2 text-body-md text-light-on-danger-bg dark:text-dark-on-danger-bg"
        >
          <span>{figureError}</span>
          <button
            type="button"
            onClick={() => setFigureError(null)}
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] px-space-2 py-0.5 rounded-sm text-label-sm hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      {diagramNotice && (
        <div
          role="status"
          className="px-space-3 py-space-2 bg-light-warning-bg dark:bg-dark-warning-bg border border-status-warning/25 rounded-sm flex items-center justify-between gap-space-2 text-body-md text-light-on-warning-bg dark:text-dark-on-warning-bg"
        >
          <span>{diagramNotice}</span>
          <button
            type="button"
            onClick={() => setDiagramNotice(null)}
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] px-space-2 py-0.5 rounded-sm text-label-sm hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      <input
        ref={diagramInputRef}
        id="diagram-file-input"
        type="file"
        accept=".svg,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleEmbedDiagramPreset(file);
          e.target.value = '';
        }}
      />
      <input
        ref={figureInputRef}
        id="figure-file-input"
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleEmbedFigureFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <div className="relative flex-1 min-h-[220px] flex flex-col bg-transparent pt-space-1 pb-space-4">
        <div
          id="editor-body-wrap"
          ref={bodyWrapRef}
          onDragOver={(e) => {
            if (e.dataTransfer?.types?.includes('Files')) {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'copy';
              if (!isDraggingFigure) setIsDraggingFigure(true);
            }
          }}
          onDragLeave={(e) => {
            if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
            setIsDraggingFigure(false);
          }}
          onDrop={(e) => {
            if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
              e.preventDefault();
              setIsDraggingFigure(false);
              void handleEmbedFigureFiles(e.dataTransfer.files);
            }
          }}
          onMouseMove={(e) => {
            if (slashOpen || !textareaRef.current) return;
            isPointerInEditorRef.current = true;
            const rect = textareaRef.current.getBoundingClientRect();
            const lh = parseFloat(getComputedStyle(textareaRef.current).lineHeight) || 26;
            const maxLines = Math.max(
              1,
              Math.ceil(textareaRef.current.scrollHeight / lh)
            );
            const rawIdx = Math.floor(
              (e.clientY - rect.top + textareaRef.current.scrollTop) / lh
            );
            hoveredLineIdxRef.current = Math.max(0, Math.min(maxLines - 1, rawIdx));
            updateActiveLineTrigger();
          }}
          onMouseLeave={() => {
            isPointerInEditorRef.current = false;
            updateActiveLineTrigger();
          }}
          className={`relative flex-1 min-h-0 flex items-stretch gap-space-2 rounded-md transition-colors duration-state-change ${
            isDraggingFigure
              ? 'outline-2 outline-dashed outline-light-primary dark:outline-dark-primary -outline-offset-2 bg-light-surface-tint/40 dark:bg-dark-surface-tint/40'
              : ''
          }`}
        >
          <div className="relative w-7 shrink-0 self-stretch">
            <button
              ref={slashBtnRef}
              id="btn-slash-trigger"
              type="button"
              aria-label="Insert block at current line"
              aria-expanded={slashOpen}
              title="Insert block (/)"
              style={{ top: `${slashBtnTop}px` }}
              onClick={(e) => {
                e.stopPropagation();
                setSlashMode('gutter');
                setSlashMenuPos({ top: slashBtnTop + 32, left: 0 });
                setSlashOpen((prev) => !prev);
              }}
              className={`absolute left-0.5 z-20 w-6 h-6 rounded-sm bg-transparent focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] items-center justify-center transition-colors duration-state-change ${
                slashOpen
                  ? 'inline-flex text-light-primary dark:text-dark-primary bg-light-surface-tint/70 dark:bg-dark-surface-tint/70'
                  : showSlashBtn
                    ? 'inline-flex text-text-muted/40 dark:text-dark-on-surface-muted/40 hover:text-light-on-surface/75 dark:hover:text-dark-on-surface/75 hover:bg-light-surface-muted/60 dark:hover:bg-dark-surface-muted/60'
                    : 'hidden'
              }`}
            >
              <PlusIcon className="w-3.5 h-3.5" />
            </button>
          </div>

          {showLineNumbers && (
            <div
              ref={lineNumbersRef}
              id="editor-line-numbers"
              aria-hidden="true"
              className="select-none text-right font-code text-code-md text-text-muted dark:text-dark-on-surface-muted pr-space-3 border-r border-border-subtle dark:border-dark-surface-muted shrink-0 tabular-nums overflow-hidden flex flex-col"
            >
              {activeSection.body.split('\n').map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    height: `${lineHeights[idx] || 26}px`,
                    lineHeight: '26px',
                  }}
                >
                  {idx + 1}
                </div>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            id="section-textarea"
            aria-label="Section Markdown content"
            placeholder="Write in Markdown, or type / to insert a table, callout, figure and more."
            wrap={autoWrap ? 'soft' : 'off'}
            value={activeSection.body}
            onChange={(e) => {
              const rawVal = e.target.value;
              const extracted = /data:image\//i.test(rawVal)
                ? extractInlineFiguresFromMarkdown(rawVal, assets)
                : null;
              const val = extracted && extracted.extractedCount > 0 ? extracted.markdown : rawVal;
              if (extracted && extracted.extractedCount > 0) {
                onChangeProseBody(val, extracted.assets);
              } else {
                onChangeProseBody(val);
              }
              const ta = e.target;
              const pos = ta.selectionStart || 0;
              const nativeEvt = e.nativeEvent as InputEvent;
              const justTypedSlash =
                (!extracted || extracted.extractedCount === 0) &&
                pos > 0 &&
                val[pos - 1] === '/' &&
                (nativeEvt.data === '/' || nativeEvt.inputType === 'insertText') &&
                (pos === 1 || /[\s\n]/.test(val[pos - 2]));

              if (justTypedSlash) {
                setSlashCharIndex(pos - 1);
                const topPx = Math.max(0, getCursorYOffset() - ta.scrollTop);
                const rawLeft = ta.offsetLeft + getCursorXOffset(pos - 1) - ta.scrollLeft;
                const maxLeft = Math.max(0, (bodyWrapRef.current?.clientWidth || 640) - 320);
                setSlashBtnTop(topPx);
                setSlashMenuPos({
                  top: topPx + 32,
                  left: Math.max(0, Math.min(maxLeft, rawLeft)),
                });
                setSlashMode('slash');
                setSlashOpen(true);
              } else if (slashOpen && slashMode === 'slash') {
                setSlashOpen(false);
              }
            }}
            onFocus={updateActiveLineTrigger}
            onClick={updateActiveLineTrigger}
            onKeyUp={updateActiveLineTrigger}
            onScroll={(e) => {
              if (lineNumbersRef.current) {
                lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
              }
              updateActiveLineTrigger();
            }}
            onBlur={() => {
              setTimeout(() => {
                if (
                  !isPointerInEditorRef.current &&
                  !slashOpen &&
                  document.activeElement !== slashBtnRef.current
                ) {
                  setShowSlashBtn(false);
                }
              }, 120);
            }}
            className={`flex-1 min-w-0 h-full overflow-y-auto bg-transparent border-0 focus:outline-none focus:ring-0 p-0 text-body-lg leading-relaxed text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted resize-none font-body ${
              autoWrap ? '' : 'whitespace-pre overflow-x-auto'
            }`}
          />

          <div
            aria-hidden="true"
            className={showLineNumbers ? 'w-14 shrink-0' : 'w-7 shrink-0'}
          />

          {slashOpen && (
            <div
              ref={slashMenuRef}
              id="slash-menu"
              role={slashSubView === 'figure' || slashSubView === 'diagram' ? 'dialog' : 'menu'}
              aria-label={
                slashSubView === 'figure'
                  ? 'Insert figure'
                  : slashSubView === 'diagram'
                    ? 'Insert SVG diagram'
                    : 'Insert document block'
              }
              style={{ top: `${slashMenuPos.top}px`, left: `${slashMenuPos.left}px` }}
              className="absolute z-30 w-80 max-w-[calc(100%-16px)] max-h-[min(70vh,460px)] overflow-y-auto bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
            >
              {slashSubView === 'figure' || slashSubView === 'diagram' ? (
                <AssetPickerPopover
                  mode={slashSubView}
                  entries={assetEntries}
                  onBack={() => setSlashSubView('root')}
                  onInsertEntries={(picked) => {
                    const md = buildInsertAssetMarkdown(picked);
                    if (md) insertRawMarkdownBlock(md);
                  }}
                  onRequestUpload={() => {
                    const targetMode = slashSubView;
                    setSlashOpen(false);
                    if (targetMode === 'diagram') {
                      diagramInputRef.current?.click();
                    } else {
                      figureInputRef.current?.click();
                    }
                  }}
                  onDropFiles={(files) => {
                    const targetMode = slashSubView;
                    setSlashOpen(false);
                    if (targetMode === 'diagram') {
                      const first = Array.from(files)[0];
                      if (first) void handleEmbedDiagramPreset(first);
                    } else {
                      void handleEmbedFigureFiles(files);
                    }
                  }}
                />
              ) : (
                <>
                  <p className="px-space-2 py-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                    Blocks
                  </p>
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="true"
                    onClick={() => setSlashSubView('figure')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <PhotoIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Figure (PNG, JPEG, SVG)
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        {assetEntries.length > 0
                          ? `Choose from ${assetEntries.length} uploaded file${assetEntries.length === 1 ? '' : 's'} or upload new`
                          : 'Embed 1 or 2 side-by-side images'}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="true"
                    onClick={() => setSlashSubView('diagram')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <AdjustmentsHorizontalIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Diagram (SVG, normative preset)
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        {(() => {
                          const svgCount = assetEntries.filter((e) => e.format === 'svg').length;
                          return svgCount > 0
                            ? `Choose from ${svgCount} uploaded SVG${svgCount === 1 ? '' : 's'} or upload with preset`
                            : 'Sanitize and restyle nodes, connectors, and labels';
                        })()}
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => insertSlashSnippet('table')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <TableCellsIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Table with caption
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        Numbered table and caption ID
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => insertSlashSnippet('landscapeTable')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <TableCellsIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Landscape table (&#123;landscape&#125;)
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        Rotated 90° on portrait A4 (222 × 170 mm)
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => insertSlashSnippet('callout')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <InformationCircleIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Callout
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        Note, Tip, Important, or Warning
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => insertSlashSnippet('clause')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <NumberedListIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Requirement clause
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        Numbered normative clause
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => insertSlashSnippet('signoff')}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <PencilIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                    <span className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Sign-off block
                      </span>
                      <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                        Formal approval signature fields
                      </span>
                    </span>
                  </button>

                  <p className="px-space-2 pt-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted border-t border-border-subtle dark:border-dark-surface-muted">
                    References
                  </p>
                  {slashSubView !== 'xref' ? (
                    <button
                      type="button"
                      role="menuitem"
                      aria-haspopup="true"
                      disabled={xrefTargets.length === 0}
                      onClick={() => setSlashSubView('xref')}
                      className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:cursor-not-allowed disabled:hover:bg-transparent"
                    >
                      <LinkIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                      <span className="flex flex-col">
                        <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                          Cross-reference
                        </span>
                        <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                          {xrefTargets.length === 0
                            ? 'Add a captioned table, figure or {#id} heading first'
                            : 'Choose a table, figure, or section to link'}
                        </span>
                      </span>
                    </button>
                  ) : (
                    <div className="flex flex-col max-h-64 overflow-y-auto" role="group" aria-label="Cross-reference target">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => setSlashSubView('root')}
                        className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 rounded-sm text-left text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                      >
                        Back
                      </button>
                      {xrefTargets.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          role="menuitem"
                          onClick={() => insertSlashSnippet('xref', t.id)}
                          className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 flex flex-col justify-center rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                        >
                          <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                            {t.label}
                          </span>
                          <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted truncate">
                            {t.title && t.title !== t.label ? `${t.title} · #${t.id}` : `#${t.id}`}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
