export type ThemeMode = 'light' | 'irvantri' | 'dark' | 'system';

export type AuthoringMode = 'Formal Document' | '16:9 Presentation';

export type DocumentStatus =
  | 'Planned'
  | 'Draft'
  | 'In Review'
  | 'Approved'
  | 'Sync Required'
  | 'Deprecated';

export type SectionGroup = 'front' | 'chapters' | 'back';

export type SectionType =
  | 'form'
  | 'distribution'
  | 'auto'
  | 'prose'
  | 'revisions'
  | 'backpage';

export interface PreflightIssue {
  msg: string;
  standard?: string;
  fieldId?: string;
  fixType?: 'insert-table-source' | 'demote-h1' | 'sanitize-svg';
  lineIdx?: number;
}

export interface DocumentSection {
  id: string;
  group: SectionGroup;
  num?: string;
  label: string;
  type: SectionType;
  body: string;
  checks?: string[];
  checkItems?: PreflightIssue[];
}

export interface DocumentCover {
  'cov-title': string;
  'cov-subtitle': string;
  'cov-id': string;
  'cov-version': string;
  'cov-status': string;
  'cov-category': string;
  'cov-date': string;
  'cov-next-review': string;
  'cov-owner': string;
  'cov-approver': string;
  'cov-classification': string;
  'cov-waiver': boolean;
  /** E02 §5.3.5 active A04 waiver record, REC-A04-001 to 999 (set when `cov-waiver` is on). */
  'cov-waiver-id'?: string;
  /** E02 §5.3.5 waiver expiry date, YYYY-MM-DD. */
  'cov-waiver-expiry'?: string;
}

export interface DistributionRow {
  name: string;
  role: string;
  org: string;
}

export interface RevisionRow {
  version: string;
  date: string;
  type: string;
  summary: string;
  approver: string;
}

export interface ContentsSettings {
  includeToc: boolean;
  tocDepth: string;
  includeTof: boolean;
  includeLot: boolean;
}

export interface BackpageSettings {
  includeInPdf: boolean;
  notice: string;
  includeColophon: boolean;
}

/** Embedded figure/diagram data URIs keyed by clean asset ID (referenced as `asset:<id>`). */
export type FigureAssetMap = Record<string, string>;

export interface FormalDocumentDraft {
  docId: string;
  createdAt: string;
  updatedAt: string;
  activeId: string;
  cover: DocumentCover;
  sections: DocumentSection[];
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  distIncludePdf?: boolean;
  revIncludePdf?: boolean;
  contentsSettings?: ContentsSettings;
  backpageSettings?: BackpageSettings;
  /** Running-header section name on body pages; absent or non-`false` means shown (#186). */
  showRunningHeaderSection?: boolean;
  /**
   * E02 §5.3.3 review watermark opt-in; absent or non-`true` means off (#185). Forced off
   * at render and cleared on status change whenever the status is Approved or Deprecated
   * (E02 §5.3.4), so it never carries into an Approved release.
   */
  showReviewWatermark?: boolean;
  assets?: FigureAssetMap;
}

export type SlideLayoutKind =
  | 'Title Cover'
  | 'Executive Summary'
  | 'Two-Column Split'
  | 'Metric Grid'
  | 'Comparison Table'
  | 'Process Timeline'
  | 'Closing Sign-off';

export interface SlideItem {
  id: string;
  num: number;
  title: string;
  layout: SlideLayoutKind;
  body: string;
  speakerNotes: string;
  footerNote?: string;
}

export interface PresentationDraft {
  docId: string;
  code: string;
  title: string;
  status: DocumentStatus;
  owner: string;
  version: string;
  date: string;
  activeSlideId: string;
  slides: SlideItem[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceItem {
  id: string;
  code: string;
  title: string;
  mode: AuthoringMode;
  status: string;
  createdAt: string;
  updatedAt: string;
  draft?: FormalDocumentDraft;
  presentation?: PresentationDraft;
}

export interface ConfirmDialogConfig {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}
