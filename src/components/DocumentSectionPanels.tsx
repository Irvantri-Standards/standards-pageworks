import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AnchorRectLike,
  computeAnchoredPopoverPosition,
  extractActiveSlashQuery,
  filterSlashMenuItems,
} from '../utils/popoverPosition';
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
import {
  buildInsertAssetMarkdown,
  DocumentAssetEntry,
  FigureAssetEntryWithApproval,
  prepareVectorPresetAssetUpdates,
} from '../utils/figureAssets';
import { ASSET_DRAG_MIME, AssetViewMode } from '../utils/assetView';
import { checkLocalStorageBudgetForChars } from '../utils/storage';
import {
  applyDiagramPreset,
  encodeSvgDataUri,
  summarizeDiagramSvgIssues,
} from '../utils/diagramSvg';
import { AssetPickerPopover, AssetPickerUploadOptions } from './AssetPickerPopover';
import {
  BackpageSettingsPanel,
  ContentsSettingsPanel,
  DistributionListPanel,
  RevisionHistoryPanel,
} from './DocumentStructuredPanels';
import {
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
  assetEntries?: FigureAssetEntryWithApproval[];
  assetViewMode?: AssetViewMode;
  onChangeAssetViewMode?: (mode: AssetViewMode) => void;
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
  assetViewMode = 'list',
  onChangeAssetViewMode = () => {},
  onChangeProseBody,
  showLineNumbers,
  autoWrap,
  textareaRef,
  onRequestConfirm,
  xrefTargets,
}: DocumentSectionPanelsProps) {
  const [slashSubView, setSlashSubView] = useState<'root' | 'xref' | 'figure'>('root');
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashMode, setSlashMode] = useState<'gutter' | 'slash'>('gutter');
  const [slashCharIndex, setSlashCharIndex] = useState(-1);
  const [slashQuery, setSlashQuery] = useState('');
  useEffect(() => {
    if (!slashOpen) {
      setSlashSubView('root');
      setSlashQuery('');
    }
  }, [slashOpen]);
  const [slashBtnTop, setSlashBtnTop] = useState(0);
  const [slashAnchorRect, setSlashAnchorRect] = useState<AnchorRectLike>({
    left: 32,
    top: 120,
    right: 56,
    bottom: 144,
    width: 24,
    height: 24,
  });
  const [slashMenuPos, setSlashMenuPos] = useState({ left: 32, top: 148, maxHeight: 460 });
  const [showSlashBtn, setShowSlashBtn] = useState(false);
  const pendingFocusMenuRef = useRef<'first' | 'last' | string | null>(null);
  const returnSubViewRef = useRef<'figure' | 'xref' | null>(null);
  const pendingUploadOptionsRef = useRef<AssetPickerUploadOptions>({
    kindFilter: 'all',
    applyVectorPreset: false,
  });
  const [lineHeights, setLineHeights] = useState<number[]>([]);
  const [isDraggingFigure, setIsDraggingFigure] = useState(false);
  const [figureError, setFigureError] = useState<string | null>(null);
  const figureInputRef = useRef<HTMLInputElement>(null);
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

  useLayoutEffect(() => {
    if (!slashOpen || !slashMenuRef.current) return;
    const rect = slashMenuRef.current.getBoundingClientRect();
    const maxCap = Math.max(180, Math.round(Math.min(window.innerHeight * 0.7, 460)));
    const pos = computeAnchoredPopoverPosition({
      anchorRect: slashAnchorRect,
      popoverWidth: Math.ceil(rect.width) || 344,
      popoverHeight: Math.ceil(rect.height) || 360,
      viewportWidth: document.documentElement.clientWidth || window.innerWidth,
      viewportHeight: window.innerHeight,
      align: 'start',
      gap: 4,
      margin: 8,
      maxCapHeight: maxCap,
    });
    if (
      pos.left !== slashMenuPos.left ||
      pos.top !== slashMenuPos.top ||
      pos.maxHeight !== slashMenuPos.maxHeight
    ) {
      setSlashMenuPos({ left: pos.left, top: pos.top, maxHeight: pos.maxHeight });
    }
  }, [slashOpen, slashSubView, slashQuery, slashAnchorRect, slashMenuPos]);

  useEffect(() => {
    if (!slashOpen || (slashSubView !== 'root' && slashSubView !== 'xref')) return;
    const target = pendingFocusMenuRef.current;
    if (!target) return;
    pendingFocusMenuRef.current = null;
    const raf = requestAnimationFrame(() => {
      const items = Array.from(
        slashMenuRef.current?.querySelectorAll<HTMLButtonElement>(
          'button[role="menuitem"]:not(:disabled)'
        ) || []
      );
      if (items.length === 0) return;
      if (target === 'first') {
        items[0].focus();
      } else if (target === 'last') {
        items[items.length - 1].focus();
      } else {
        const match = items.find((el) => el.dataset.slashItem === target);
        (match || items[0]).focus();
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [slashOpen, slashSubView]);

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
      if (e.key === 'Escape') {
        if (slashSubView !== 'root') {
          pendingFocusMenuRef.current = slashSubView;
          setSlashSubView('root');
          return;
        }
        setSlashOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [slashOpen, slashSubView]);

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

  const getCaretAnchorRect = (charPos: number): AnchorRectLike => {
    const ta = textareaRef.current;
    if (!ta) return slashAnchorRect;
    const taRect = ta.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
    const x = taRect.left + Math.max(0, getCursorXOffset(charPos) - ta.scrollLeft);
    const y = taRect.top + Math.max(0, getCursorYOffset() - ta.scrollTop);
    return {
      left: x,
      top: y,
      right: x + 2,
      bottom: y + lh,
      width: 2,
      height: lh,
    };
  };

  const updateActiveLineTrigger = (source: 'pointer' | 'cursor' = 'cursor') => {
    const ta = textareaRef.current;
    if (!ta || slashOpen) return;
    const isFocused = document.activeElement === ta;
    if (!isPointerInEditorRef.current && !isFocused) {
      setShowSlashBtn(false);
      return;
    }
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
    const topPx =
      source === 'pointer' && isPointerInEditorRef.current
        ? Math.max(0, hoveredLineIdxRef.current * lh - ta.scrollTop)
        : Math.max(0, getCursorYOffset() - ta.scrollTop);
    setSlashBtnTop(topPx);
    setShowSlashBtn(true);
  };

  const getSlashTokenEnd = (ta: HTMLTextAreaElement): number => {
    const fallbackEnd = slashCharIndex + 1 + slashQuery.length;
    if (slashCharIndex < 0 || ta.value[slashCharIndex] !== '/') return slashCharIndex + 1;
    const candidate = ta.value.slice(slashCharIndex + 1, fallbackEnd);
    return candidate === slashQuery && !/\s/.test(candidate) ? fallbackEnd : slashCharIndex + 1;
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
      const endIdx = getSlashTokenEnd(ta);
      const before = ta.value.slice(0, slashCharIndex);
      const after = ta.value.slice(endIdx);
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

  const insertRawMarkdownBlock = (
    snippet: string,
    nextAssets?: FigureAssetMap,
    slashSnapshot?: { mode: 'gutter' | 'slash'; charIndex: number; query: string }
  ) => {
    const ta = textareaRef.current;
    if (!ta) {
      const prev = activeSection.body || '';
      onChangeProseBody(prev ? `${prev}\n\n${snippet}` : snippet, nextAssets);
      setSlashOpen(false);
      setSlashCharIndex(-1);
      return;
    }
    const mode = slashSnapshot ? slashSnapshot.mode : slashMode;
    const charIdx = slashSnapshot ? slashSnapshot.charIndex : slashCharIndex;
    const query = slashSnapshot ? slashSnapshot.query : slashQuery;
    let nextValue = ta.value;
    let nextCursorPos = ta.value.length;
    if (mode === 'slash' && charIdx >= 0 && ta.value[charIdx] === '/') {
      const fallbackEnd = charIdx + 1 + query.length;
      const candidate = ta.value.slice(charIdx + 1, fallbackEnd);
      const endIdx =
        candidate === query && !/\s/.test(candidate) ? fallbackEnd : charIdx + 1;
      const before = ta.value.slice(0, charIdx);
      const after = ta.value.slice(endIdx);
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

  const handleEmbedFigureFiles = async (
    fileList: FileList | File[],
    options?: Partial<AssetPickerUploadOptions>
  ) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    setFigureError(null);
    setDiagramNotice(null);
    const kindFilter = options?.kindFilter ?? 'all';
    const applyVectorPreset = Boolean(options?.applyVectorPreset);

    if (files.length > MAX_FIGURE_IMAGES) {
      setFigureError(
        `Select or drop at most ${MAX_FIGURE_IMAGES} figures per block (E05 §5.6.3 side-by-side limit).`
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
      const lowerName = (file.name || '').toLowerCase();
      const isSvg = lowerName.endsWith('.svg') || file.type === 'image/svg+xml';
      if (kindFilter === 'vector' && !isSvg) {
        setFigureError(
          `"${file.name}" is not a vector SVG. Switch the filter to All or Image to upload raster images, or drop an SVG.`
        );
        return;
      }
      if (kindFilter === 'image' && isSvg) {
        setFigureError(
          `"${file.name}" is a vector SVG. Switch the filter to All or Vector to upload SVG figures.`
        );
        return;
      }
      totalEstimatedChars += estimateBase64DataUriChars(file.size);
    }

    if (!applyVectorPreset) {
      // Active formal draft is stored in both DRAFT_KEY and LIBRARY_KEY.
      const budgetCheck = checkLocalStorageBudgetForChars(totalEstimatedChars * 2);
      if (!budgetCheck.ok) {
        setFigureError(budgetCheck.error || 'Not enough offline browser storage to embed figure.');
        return;
      }
    }

    try {
      const readAsDataUri = (f: File) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error(`Could not read "${f.name}".`));
          reader.readAsDataURL(f);
        });

      const presetIssuesNotes: string[] = [];
      const encoded: { name: string; alt: string; dataUri: string }[] = [];
      let encodedChars = 0;

      for (const f of files) {
        const lowerName = (f.name || '').toLowerCase();
        const isSvg = lowerName.endsWith('.svg') || f.type === 'image/svg+xml';
        const alt = deriveAltFromFilename(f.name);
        if (applyVectorPreset && isSvg) {
          const text = await f.text();
          const preset = applyDiagramPreset(text);
          if (!preset.svg) {
            setFigureError(
              `"${f.name}" is not a usable SVG (${summarizeDiagramSvgIssues(preset.issues) || 'no SVG root element'}).`
            );
            return;
          }
          const dataUri = encodeSvgDataUri(preset.svg);
          encodedChars += dataUri.length;
          encoded.push({ name: f.name, alt, dataUri });
          if (preset.issues.length > 0) {
            presetIssuesNotes.push(
              `Normative vector preset applied to "${f.name}". Removed ${summarizeDiagramSvgIssues(preset.issues)} (E05 §5.6.4); review the figure in the preview.`
            );
          }
        } else {
          const dataUri = await readAsDataUri(f);
          encodedChars += dataUri.length;
          encoded.push({ name: f.name, alt, dataUri });
        }
      }

      if (applyVectorPreset) {
        const budgetCheck = checkLocalStorageBudgetForChars(encodedChars * 2);
        if (!budgetCheck.ok) {
          setFigureError(budgetCheck.error || 'Not enough offline browser storage to embed figure.');
          return;
        }
      }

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
      if (presetIssuesNotes.length > 0) {
        setDiagramNotice(presetIssuesNotes.join(' '));
      }
    } catch {
      setFigureError('Could not read the selected figure. Please try again.');
    }
  };

  const handleInsertPickedFigures = (
    picked: DocumentAssetEntry[],
    applyVectorPreset: boolean
  ) => {
    if (picked.length === 0) return;
    setFigureError(null);
    setDiagramNotice(null);

    const enrichedPicked: FigureAssetEntryWithApproval[] = picked.map(
      (entry) => assetEntries.find((a) => a.id === entry.id) || entry
    );
    const md = buildInsertAssetMarkdown(enrichedPicked);
    if (!md) return;

    if (!applyVectorPreset) {
      insertRawMarkdownBlock(md);
      return;
    }

    const prep = prepareVectorPresetAssetUpdates(enrichedPicked, assets);
    if (!prep.ok) {
      setSlashOpen(false);
      setFigureError(prep.error);
      return;
    }
    if (prep.changedEntries.length === 0) {
      insertRawMarkdownBlock(md);
      return;
    }

    const budgetCheck = checkLocalStorageBudgetForChars(prep.additionalChars);
    if (!budgetCheck.ok) {
      setSlashOpen(false);
      setFigureError(
        budgetCheck.error || 'Not enough offline browser storage to update figure.'
      );
      return;
    }

    if (prep.approvedEntries.length > 0) {
      const target = prep.approvedEntries[0];
      const usageLabels = (target.docUsages || [])
        .slice(0, 3)
        .map((d) => `${d.code}${d.isApproved ? ' (Approved)' : ''}`);
      const extraCount = (target.docUsages?.length || 0) - 3;
      const usageSummary =
        usageLabels.length > 0
          ? ` (${usageLabels.join(', ')}${extraCount > 0 ? ` +${extraCount} more` : ''})`
          : '';
      const approvedCount = target.approvedDocCount ?? 1;
      const slashSnapshot = {
        mode: slashMode,
        charIndex: slashCharIndex,
        query: slashQuery,
      };
      setSlashOpen(false);
      setSlashCharIndex(-1);
      onRequestConfirm({
        title: 'Apply normative vector preset in Approved folio',
        message: `"${target.id}" is referenced in ${approvedCount} Approved ${approvedCount === 1 ? 'folio' : 'folios'}${usageSummary}. Applying the normative vector preset updates this SVG everywhere it is referenced.`,
        confirmLabel: 'Apply normative vector preset',
        onConfirm: () => {
          insertRawMarkdownBlock(md, prep.nextAssets, slashSnapshot);
          if (prep.issueNotices.length > 0) {
            setDiagramNotice(prep.issueNotices.join(' '));
          }
        },
      });
      return;
    }

    insertRawMarkdownBlock(md, prep.nextAssets);
    if (prep.issueNotices.length > 0) {
      setDiagramNotice(prep.issueNotices.join(' '));
    }
  };

  const slashBlockItems = useMemo(
    () => [
      {
        id: 'figure',
        title: 'Figure',
        desc: 'Insert image or vector figure, or upload new',
        keywords: 'figure png jpeg svg image vector diagram normative preset photo upload',
        hasPopup: true,
        icon: <PhotoIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />,
        onSelect: () => {
          returnSubViewRef.current = 'figure';
          setSlashSubView('figure');
        },
      },
      {
        id: 'table',
        title: 'Table with caption',
        desc: 'Numbered table and caption ID',
        keywords: 'table caption markdown',
        hasPopup: false,
        icon: <TableCellsIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />,
        onSelect: () => insertSlashSnippet('table'),
      },
      {
        id: 'landscapeTable',
        title: 'Landscape table',
        desc: 'Rotated 90° wide table (222 × 170 mm)',
        keywords: 'landscape wide rotated table',
        hasPopup: false,
        icon: <TableCellsIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />,
        onSelect: () => insertSlashSnippet('landscapeTable'),
      },
      {
        id: 'callout',
        title: 'Callout',
        desc: 'Note, Tip, Important, or Warning',
        keywords: 'callout note tip important warning caution summary',
        hasPopup: false,
        icon: (
          <InformationCircleIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />
        ),
        onSelect: () => insertSlashSnippet('callout'),
      },
      {
        id: 'clause',
        title: 'Requirement clause',
        desc: 'Numbered normative clause',
        keywords: 'requirement clause numbered normative',
        hasPopup: false,
        icon: <NumberedListIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />,
        onSelect: () => insertSlashSnippet('clause'),
      },
      {
        id: 'signoff',
        title: 'Sign-off block',
        desc: 'Formal approval signature fields',
        keywords: 'signoff sign-off signature approval',
        hasPopup: false,
        icon: <PencilIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />,
        onSelect: () => insertSlashSnippet('signoff'),
      },
    ],
    []
  );

  const slashReferenceItems = useMemo(
    () => [
      {
        id: 'xref',
        title: 'Cross-reference',
        desc:
          xrefTargets.length === 0
            ? 'Add a captioned table, figure or {#id} heading first'
            : 'Choose a table, figure, or section to link',
        keywords: 'cross reference xref link anchor section table figure',
        disabled: xrefTargets.length === 0,
        hasPopup: true,
        icon: <LinkIcon className="w-5 h-5 shrink-0 text-light-primary dark:text-dark-primary" />,
        onSelect: () => {
          returnSubViewRef.current = 'xref';
          pendingFocusMenuRef.current = 'first';
          setSlashSubView('xref');
        },
      },
    ],
    [xrefTargets.length]
  );

  const filteredSlashBlocks = useMemo(
    () => filterSlashMenuItems(slashBlockItems, slashMode === 'slash' ? slashQuery : ''),
    [slashBlockItems, slashMode, slashQuery]
  );
  const filteredSlashRefs = useMemo(
    () => filterSlashMenuItems(slashReferenceItems, slashMode === 'slash' ? slashQuery : ''),
    [slashReferenceItems, slashMode, slashQuery]
  );

  const closeSlashAndRestoreFocus = () => {
    const prevMode = slashMode;
    setSlashOpen(false);
    requestAnimationFrame(() => {
      if (prevMode === 'gutter') {
        slashBtnRef.current?.focus();
      } else {
        textareaRef.current?.focus();
      }
    });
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

  const openAnchoredSubView = (
    subView: 'figure' | 'xref',
    anchorEl: HTMLElement
  ) => {
    const rect = anchorEl.getBoundingClientRect();
    setSlashAnchorRect({
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    });
    setSlashMode('gutter');
    setSlashQuery('');
    returnSubViewRef.current = subView;
    if (subView === 'xref') {
      pendingFocusMenuRef.current = 'first';
    }
    setSlashSubView(subView);
    setSlashOpen(true);
  };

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
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm hover:underline shrink-0"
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
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      <input
        ref={figureInputRef}
        id="figure-file-input"
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleEmbedFigureFiles(e.target.files, pendingUploadOptionsRef.current);
          }
          pendingUploadOptionsRef.current = { kindFilter: 'all', applyVectorPreset: false };
          e.target.value = '';
        }}
      />

      {/* Quiet Ghost Authoring Strip */}
      <div
        role="toolbar"
        aria-label="Insert document blocks"
        className="shrink-0 pb-space-2 border-b border-border-subtle dark:border-dark-surface-muted flex flex-wrap items-center gap-space-3 md:gap-space-1"
      >
        <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted mr-space-2">
          Insert
        </span>
        <button
          type="button"
          onClick={() => insertSlashSnippet('table')}
          className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
        >
          Table
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={(e) => openAnchoredSubView('figure', e.currentTarget)}
          className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
        >
          Figure
        </button>
        <button
          type="button"
          onClick={() => insertSlashSnippet('callout')}
          className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
        >
          Callout
        </button>
        <button
          type="button"
          disabled={xrefTargets.length === 0}
          aria-haspopup="menu"
          title={
            xrefTargets.length === 0
              ? 'Add a captioned table, figure, or {#id} heading first'
              : 'Insert cross-reference'
          }
          onClick={(e) => openAnchoredSubView('xref', e.currentTarget)}
          className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep disabled:opacity-40 disabled:cursor-not-allowed text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
        >
          Cross-reference
        </button>
        <button
          type="button"
          onClick={() => insertSlashSnippet('signoff')}
          className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep text-label-sm transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
        >
          Sign-off
        </button>
      </div>

      <div className="relative flex-1 min-h-[220px] flex flex-col bg-transparent pb-space-4">
        <div
          id="editor-body-wrap"
          ref={bodyWrapRef}
          onDragOver={(e) => {
            const types = e.dataTransfer?.types;
            if (types?.includes('Files') || types?.includes(ASSET_DRAG_MIME)) {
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
            const rawAssetDrag = e.dataTransfer?.getData(ASSET_DRAG_MIME);
            if (rawAssetDrag) {
              e.preventDefault();
              setIsDraggingFigure(false);
              try {
                const parsed = JSON.parse(rawAssetDrag);
                if (Array.isArray(parsed)) {
                  const picked = parsed
                    .map((id) => assetEntries.find((entry) => entry.id === id))
                    .filter((entry): entry is DocumentAssetEntry => Boolean(entry));
                  if (picked.length > 0) {
                    const md = buildInsertAssetMarkdown(picked);
                    if (md) insertRawMarkdownBlock(md);
                  }
                }
              } catch {
                // Ignore malformed internal drag payload
              }
              return;
            }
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
            const lh = parseFloat(getComputedStyle(textareaRef.current).lineHeight) || 24;
            const maxLines = Math.max(
              1,
              Math.ceil(textareaRef.current.scrollHeight / lh)
            );
            const rawIdx = Math.floor(
              (e.clientY - rect.top + textareaRef.current.scrollTop) / lh
            );
            hoveredLineIdxRef.current = Math.max(0, Math.min(maxLines - 1, rawIdx));
            updateActiveLineTrigger('pointer');
          }}
          onMouseLeave={() => {
            isPointerInEditorRef.current = false;
            updateActiveLineTrigger('cursor');
          }}
          className={`relative flex-1 min-h-0 flex items-stretch gap-space-4 rounded-md pl-12 md:pl-0 transition-colors duration-state-change ${
            isDraggingFigure
              ? 'outline-2 outline-dashed outline-light-primary dark:outline-dark-primary -outline-offset-2 bg-light-surface-tint/40 dark:bg-dark-surface-tint/40'
              : ''
          }`}
        >
          <button
            ref={slashBtnRef}
            id="btn-slash-trigger"
            type="button"
            aria-label="Insert block at current line"
            aria-haspopup="menu"
            aria-expanded={slashOpen}
            aria-controls={slashOpen ? 'slash-menu' : undefined}
            title="Insert block (/)"
            style={{ top: `${slashBtnTop}px` }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                e.stopPropagation();
                const rect = e.currentTarget.getBoundingClientRect();
                setSlashAnchorRect({
                  left: rect.left,
                  top: rect.top,
                  right: rect.right,
                  bottom: rect.bottom,
                  width: rect.width,
                  height: rect.height,
                });
                setSlashMode('gutter');
                setSlashQuery('');
                pendingFocusMenuRef.current = 'first';
                setSlashOpen(true);
              } else if (e.key === 'Enter' || e.key === ' ') {
                if (!slashOpen) {
                  pendingFocusMenuRef.current = 'first';
                }
              }
            }}
            onClick={(e) => {
              e.stopPropagation();
              const rect = e.currentTarget.getBoundingClientRect();
              setSlashAnchorRect({
                left: rect.left,
                top: rect.top,
                right: rect.right,
                bottom: rect.bottom,
                width: rect.width,
                height: rect.height,
              });
              setSlashMode('gutter');
              setSlashQuery('');
              setSlashOpen((prev) => !prev);
            }}
            className={`absolute left-0 md:-left-8 z-20 w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm bg-transparent focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] items-center justify-center transition-colors duration-state-change ${
              slashOpen
                ? 'inline-flex text-light-primary dark:text-dark-primary bg-light-surface-tint/70 dark:bg-dark-surface-tint/70'
                : showSlashBtn
                  ? 'inline-flex text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-muted/60 dark:hover:bg-dark-surface-muted/60'
                  : 'hidden'
            }`}
          >
            <PlusIcon className="w-3.5 h-3.5" />
          </button>

          {showLineNumbers && (
            <div
              ref={lineNumbersRef}
              id="editor-line-numbers"
              aria-hidden="true"
              className="w-6 select-none text-right font-code text-[12px] leading-6 text-text-muted dark:text-dark-on-surface-muted shrink-0 tabular-nums overflow-hidden flex flex-col"
            >
              {activeSection.body.split('\n').map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    height: `${lineHeights[idx] || 24}px`,
                    lineHeight: '24px',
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
                setSlashQuery('');
                const topPx = Math.max(0, getCursorYOffset() - ta.scrollTop);
                setSlashBtnTop(topPx);
                setSlashAnchorRect(getCaretAnchorRect(pos - 1));
                setSlashMode('slash');
                setSlashOpen(true);
              } else if (slashOpen && slashMode === 'slash') {
                const activeQuery = extractActiveSlashQuery(val, pos);
                if (activeQuery && activeQuery.slashIndex === slashCharIndex) {
                  setSlashQuery(activeQuery.query);
                } else {
                  setSlashOpen(false);
                }
              }
            }}
            onKeyDown={(e) => {
              if (!slashOpen || (slashSubView !== 'root' && slashSubView !== 'xref')) return;
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                const items = Array.from(
                  slashMenuRef.current?.querySelectorAll<HTMLButtonElement>(
                    'button[role="menuitem"]:not(:disabled)'
                  ) || []
                );
                if (items.length === 0) return;
                e.preventDefault();
                const target = e.key === 'ArrowDown' ? items[0] : items[items.length - 1];
                target.focus();
              }
            }}
            onFocus={() => updateActiveLineTrigger('cursor')}
            onClick={() => updateActiveLineTrigger('cursor')}
            onKeyUp={() => updateActiveLineTrigger('cursor')}
            onScroll={(e) => {
              if (lineNumbersRef.current) {
                lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
              }
              updateActiveLineTrigger('cursor');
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
            className={`flex-1 min-w-0 h-full overflow-y-auto bg-transparent border-0 focus:outline-none focus:ring-0 p-0 text-[13px] leading-6 text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted resize-none font-code ${
              autoWrap ? '' : 'whitespace-pre overflow-x-auto'
            }`}
          />

          {slashOpen && (
            <div
              ref={slashMenuRef}
              id="slash-menu"
              role={slashSubView === 'figure' ? 'dialog' : 'menu'}
              aria-label={
                slashSubView === 'figure'
                  ? 'Insert figure'
                  : 'Insert document block'
              }
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  e.stopPropagation();
                  if (slashSubView !== 'root') {
                    pendingFocusMenuRef.current = returnSubViewRef.current || slashSubView;
                    setSlashSubView('root');
                  } else {
                    closeSlashAndRestoreFocus();
                  }
                  return;
                }
                if (e.key === 'Tab') {
                  if (slashSubView === 'root' || slashSubView === 'xref') {
                    setSlashOpen(false);
                  }
                  return;
                }
                if (slashSubView !== 'root' && slashSubView !== 'xref') return;
                if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
                const items = Array.from(
                  slashMenuRef.current?.querySelectorAll<HTMLButtonElement>(
                    'button[role="menuitem"]:not(:disabled)'
                  ) || []
                );
                if (items.length === 0) return;
                e.preventDefault();
                const idx = items.indexOf(document.activeElement as HTMLButtonElement);
                let nextIdx = 0;
                if (e.key === 'Home') {
                  nextIdx = 0;
                } else if (e.key === 'End') {
                  nextIdx = items.length - 1;
                } else if (e.key === 'ArrowDown') {
                  nextIdx = idx >= 0 ? (idx + 1) % items.length : 0;
                } else {
                  nextIdx = idx >= 0 ? (idx - 1 + items.length) % items.length : items.length - 1;
                }
                items[nextIdx].focus();
              }}
              style={{
                left: `${slashMenuPos.left}px`,
                top: `${slashMenuPos.top}px`,
                maxHeight: `${slashMenuPos.maxHeight}px`,
                scrollbarGutter: 'auto',
              }}
              className="fixed z-30 w-[344px] max-w-[calc(100vw-16px)] min-w-0 overflow-x-hidden overflow-y-auto bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-2 flex flex-col gap-space-3 md:gap-space-1"
            >
              {slashSubView === 'figure' ? (
                <AssetPickerPopover
                  entries={assetEntries}
                  viewMode={assetViewMode}
                  onChangeViewMode={onChangeAssetViewMode}
                  onBack={() => {
                    pendingFocusMenuRef.current = returnSubViewRef.current || slashSubView;
                    setSlashSubView('root');
                  }}
                  onInsertEntries={handleInsertPickedFigures}
                  onRequestUpload={(uploadOptions) => {
                    pendingUploadOptionsRef.current = uploadOptions;
                    setSlashOpen(false);
                    if (figureInputRef.current) {
                      figureInputRef.current.accept =
                        uploadOptions.kindFilter === 'vector'
                          ? '.svg,image/svg+xml'
                          : uploadOptions.kindFilter === 'image'
                            ? '.png,.jpg,.jpeg,image/png,image/jpeg'
                            : '.png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml';
                      figureInputRef.current.click();
                    }
                  }}
                  onDropFiles={(files, dropOptions) => {
                    setSlashOpen(false);
                    void handleEmbedFigureFiles(files, dropOptions);
                  }}
                />
              ) : (
                <>
                  {filteredSlashBlocks.length === 0 && filteredSlashRefs.length === 0 ? (
                    <p className="px-space-3 py-space-2 text-body-md text-text-muted dark:text-dark-on-surface-muted">
                      No matching blocks for &ldquo;{slashQuery}&rdquo;.
                    </p>
                  ) : (
                    <>
                      {filteredSlashBlocks.length > 0 && (
                        <>
                          <p className="shrink-0 px-space-3 py-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                            Blocks
                          </p>
                          {filteredSlashBlocks.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              role="menuitem"
                              data-slash-item={item.id}
                              aria-haspopup={item.hasPopup ? 'true' : undefined}
                              onClick={item.onSelect}
                              className="shrink-0 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-4 py-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                            >
                              {item.icon}
                              <span className="flex flex-col gap-space-1 min-w-0">
                                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                                  {item.title}
                                </span>
                                <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                                  {item.desc}
                                </span>
                              </span>
                            </button>
                          ))}
                        </>
                      )}

                      {filteredSlashRefs.length > 0 && (
                        <>
                          <p
                            className={`shrink-0 px-space-3 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted ${
                              filteredSlashBlocks.length > 0
                                ? 'pt-space-2 border-t border-border-subtle dark:border-dark-surface-muted'
                                : 'pt-space-1'
                            }`}
                          >
                            References
                          </p>
                          {slashSubView !== 'xref' ? (
                            filteredSlashRefs.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                role="menuitem"
                                data-slash-item={item.id}
                                aria-haspopup="true"
                                disabled={item.disabled}
                                onClick={item.onSelect}
                                className="shrink-0 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-4 py-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                              >
                                {item.icon}
                                <span className="flex flex-col gap-space-1 min-w-0">
                                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                                    {item.title}
                                  </span>
                                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                                    {item.desc}
                                  </span>
                                </span>
                              </button>
                            ))
                          ) : (
                            <div
                              style={{ scrollbarGutter: 'auto' }}
                              className="shrink-0 flex flex-col gap-space-3 md:gap-space-1 max-h-64 overflow-y-auto"
                              role="group"
                              aria-label="Cross-reference target"
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  pendingFocusMenuRef.current = 'xref';
                                  setSlashSubView('root');
                                }}
                                className="shrink-0 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-4 py-space-2 rounded-sm text-left text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                              >
                                Back
                              </button>
                              {xrefTargets.map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => insertSlashSnippet('xref', t.id)}
                                  className="shrink-0 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-4 py-space-3 flex flex-col gap-space-1 justify-center rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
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
                    </>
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
