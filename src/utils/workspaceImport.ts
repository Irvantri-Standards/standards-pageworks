import {
  FigureAssetMap,
  FormalDocumentDraft,
  PresentationDraft,
  WorkspaceItem,
} from '../types/pageworks';
import { readLegacyFilledCopy } from './legacyFilledCopy';
import { extractInlineFiguresFromMarkdown, sanitizeFigureAssetMap } from './figures';
import { normalizeDocumentSections } from './nomenclature';
import {
  createDefaultCover,
  createDefaultDistributionRows,
  createDefaultRevisionRows,
  separateFolioIds,
} from './workspaceDefaults';
import { bundleReferencedAssetsForDraft, mergeAssetsIntoWorkspace } from './workspaceAssets';

// Strict import validation & normalization for `.json` / `.pageworks.json`
// bundles, raw drafts, and `.md` / `.txt` / `.html` files. Invalid input is
// reported through `errors`, never replaced with mock data (AGENTS.md §2).

export interface ImportFilesResult {
  items: WorkspaceItem[];
  errors: string[];
  workspaceAssets?: FigureAssetMap;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isValidFormalDraftShape(val: unknown): val is FormalDocumentDraft {
  return (
    isPlainRecord(val) &&
    isPlainRecord(val.cover) &&
    Array.isArray(val.sections) &&
    val.sections.length > 0
  );
}

function isValidPresentationDraftShape(val: unknown): val is PresentationDraft {
  return (
    isPlainRecord(val) &&
    Array.isArray(val.slides) &&
    val.slides.length > 0 &&
    val.slides.every((s) => isPlainRecord(s) && typeof s.id === 'string')
  );
}

function normalizeImportedWorkspaceItem(
  raw: unknown,
  fallbackCode: string,
  fallbackTitle: string,
  nowIso: string
): WorkspaceItem | null {
  if (!isPlainRecord(raw)) return null;

  if (isValidPresentationDraftShape(raw.presentation)) {
    const deck = raw.presentation;
    const newDeckId =
      (typeof raw.id === 'string' && raw.id.trim()) ||
      (typeof deck.docId === 'string' && deck.docId.trim()) ||
      `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      id: newDeckId,
      code: (typeof raw.code === 'string' && raw.code) || deck.code || fallbackCode,
      title: (typeof raw.title === 'string' && raw.title) || deck.title || fallbackTitle,
      mode: '16:9 Presentation',
      status: (typeof raw.status === 'string' && raw.status) || deck.status || 'Draft',
      createdAt: (typeof raw.createdAt === 'string' && raw.createdAt) || deck.createdAt || nowIso,
      updatedAt: (typeof raw.updatedAt === 'string' && raw.updatedAt) || deck.updatedAt || nowIso,
      presentation: {
        ...deck,
        docId: newDeckId,
        activeSlideId: deck.activeSlideId || deck.slides[0]?.id || 'slide-1',
        createdAt: deck.createdAt || nowIso,
        updatedAt: deck.updatedAt || nowIso,
      },
    };
  }

  if (isValidFormalDraftShape(raw.draft)) {
    const docDraft = raw.draft;
    const newDocId =
      (typeof raw.id === 'string' && raw.id.trim()) ||
      (typeof docDraft.docId === 'string' && docDraft.docId.trim()) ||
      `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      id: newDocId,
      code:
        (typeof raw.code === 'string' && raw.code) ||
        docDraft.cover['cov-id'] ||
        fallbackCode,
      title:
        (typeof raw.title === 'string' && raw.title) ||
        docDraft.cover['cov-title'] ||
        fallbackTitle,
      mode: 'Formal Document',
      status:
        (typeof raw.status === 'string' && raw.status) ||
        docDraft.cover['cov-status'] ||
        'Draft',
      createdAt:
        (typeof raw.createdAt === 'string' && raw.createdAt) || docDraft.createdAt || nowIso,
      updatedAt:
        (typeof raw.updatedAt === 'string' && raw.updatedAt) || docDraft.updatedAt || nowIso,
      draft: {
        ...docDraft,
        docId: newDocId,
        sections: normalizeDocumentSections(docDraft.sections),
        assets: sanitizeFigureAssetMap(docDraft.assets),
        distributionRows: Array.isArray(docDraft.distributionRows)
          ? docDraft.distributionRows
          : createDefaultDistributionRows(),
        revisionRows: Array.isArray(docDraft.revisionRows)
          ? docDraft.revisionRows
          : createDefaultRevisionRows(),
      },
    };
  }

  return null;
}

export async function parseImportedFilesDetailed(
  files: FileList | File[],
  existingCount: number
): Promise<ImportFilesResult> {
  const nowIso = new Date().toISOString();
  const imported: WorkspaceItem[] = [];
  const errors: string[] = [];
  const legacyMessages: string[] = [];
  let importedWorkspaceAssets: FigureAssetMap | undefined;
  let seq = existingCount + 1;

  for (const file of Array.from(files)) {
    const text = await file.text();
    const nameNoExt = file.name.replace(/\.(pageworks\.json|json|md|html|htm|txt)$/i, '');
    const fallbackCode = `IMP-${String(seq).padStart(3, '0')}`;

    if (/\.json$/i.test(file.name)) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        errors.push(`"${file.name}" is not valid JSON.`);
        continue;
      }

      if (!isPlainRecord(parsed)) {
        errors.push(`"${file.name}" does not contain a valid Standards Pageworks JSON object.`);
        continue;
      }

      // Workspace bundle: { items: WorkspaceItem[], workspaceAssets?: FigureAssetMap }
      if (Array.isArray(parsed.items)) {
        const bundleAssets = sanitizeFigureAssetMap(parsed.workspaceAssets);
        if (bundleAssets) {
          importedWorkspaceAssets = mergeAssetsIntoWorkspace(
            importedWorkspaceAssets || {},
            bundleAssets
          ).workspaceAssets;
        }
        let addedFromBundle = 0;
        let skippedFromBundle = 0;
        parsed.items.forEach((rawItem) => {
          const normalized = normalizeImportedWorkspaceItem(
            rawItem,
            `IMP-${String(seq).padStart(3, '0')}`,
            nameNoExt,
            nowIso
          );
          if (normalized) {
            // Each folio carries the figures it uses, so the import can rename them safely.
            const figures =
              normalized.draft && bundleReferencedAssetsForDraft(normalized.draft, bundleAssets);
            if (normalized.draft && figures) {
              normalized.draft.assets = { ...normalized.draft.assets, ...figures };
            }
            imported.push(normalized);
            seq += 1;
            addedFromBundle += 1;
          } else {
            skippedFromBundle += 1;
          }
        });
        if (addedFromBundle === 0 && !bundleAssets) {
          errors.push(`"${file.name}" contains no valid Standards Pageworks folios.`);
        } else if (skippedFromBundle > 0) {
          errors.push(
            `Skipped ${skippedFromBundle} malformed folio${skippedFromBundle === 1 ? '' : 's'} in "${file.name}".`
          );
        }
        continue;
      }

      // Single wrapped WorkspaceItem
      const wrapped = normalizeImportedWorkspaceItem(parsed, fallbackCode, nameNoExt, nowIso);
      if (wrapped) {
        imported.push(wrapped);
        seq += 1;
        continue;
      }

      // Raw PresentationDraft (.pageworks.json)
      if (isValidPresentationDraftShape(parsed)) {
        const deck = parsed;
        const newDeckId =
          (typeof deck.docId === 'string' && deck.docId.trim()) ||
          `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        imported.push({
          id: newDeckId,
          code: deck.code || fallbackCode,
          title: deck.title || nameNoExt,
          mode: '16:9 Presentation',
          status: deck.status || 'Draft',
          createdAt: deck.createdAt || nowIso,
          updatedAt: deck.updatedAt || nowIso,
          presentation: {
            ...deck,
            docId: newDeckId,
            activeSlideId: deck.activeSlideId || deck.slides[0]?.id || 'slide-1',
            createdAt: deck.createdAt || nowIso,
            updatedAt: deck.updatedAt || nowIso,
          },
        });
        seq += 1;
        continue;
      }

      // Raw FormalDocumentDraft (.pageworks.json)
      if (isValidFormalDraftShape(parsed)) {
        const docDraft = parsed;
        const newDocId =
          (typeof docDraft.docId === 'string' && docDraft.docId.trim()) ||
          `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        imported.push({
          id: newDocId,
          code: docDraft.cover['cov-id'] || fallbackCode,
          title: docDraft.cover['cov-title'] || nameNoExt,
          mode: 'Formal Document',
          status: docDraft.cover['cov-status'] || 'Draft',
          createdAt: docDraft.createdAt || nowIso,
          updatedAt: docDraft.updatedAt || nowIso,
          draft: {
            ...docDraft,
            docId: newDocId,
            sections: normalizeDocumentSections(docDraft.sections),
            assets: sanitizeFigureAssetMap(docDraft.assets),
            distributionRows: Array.isArray(docDraft.distributionRows)
              ? docDraft.distributionRows
              : createDefaultDistributionRows(),
            revisionRows: Array.isArray(docDraft.revisionRows)
              ? docDraft.revisionRows
              : createDefaultRevisionRows(),
          },
        });
        seq += 1;
        continue;
      }

      errors.push(`"${file.name}" is not a recognized Standards Pageworks JSON file.`);
      continue;
    }

    if (/\.html?$/i.test(file.name)) {
      const legacy = readLegacyFilledCopy(text, fallbackCode, nowIso);
      if (legacy) {
        if ('error' in legacy) {
          legacyMessages.push(`"${file.name}" was not imported: ${legacy.error}.`);
        } else {
          imported.push(legacy.item);
          if (legacy.notes.length)
            legacyMessages.push(`From "${file.name}": ${legacy.notes.join(' ')}`);
          seq += 1;
        }
        continue;
      }
      let title = nameNoExt;
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const h1 = doc.querySelector('h1, title');
      if (h1 && h1.textContent?.trim()) title = h1.textContent.trim();
      const bodyText = (doc.body?.textContent || '').trim();
      if (!bodyText) {
        errors.push(`"${file.name}" does not contain extractable HTML text.`);
        continue;
      }
      const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      imported.push({
        id: docId,
        code: fallbackCode,
        title,
        mode: 'Formal Document',
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        draft: {
          docId,
          createdAt: nowIso,
          updatedAt: nowIso,
          activeId: 'ch1',
          cover: createDefaultCover({
            'cov-title': title,
            'cov-id': fallbackCode,
            'cov-status': 'Draft',
          }),
          sections: [
            { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
            { id: 'dist', group: 'front', label: 'Distribution List', type: 'distribution', body: '' },
            { id: 'toc', group: 'front', label: 'Table of Contents', type: 'auto', body: '' },
            {
              id: 'ch1',
              group: 'chapters',
              num: '1',
              label: 'Imported Content',
              type: 'prose',
              body: bodyText,
            },
            { id: 'history', group: 'back', label: 'Revision History', type: 'revisions', body: '' },
            { id: 'backpage', group: 'back', label: 'Back Page', type: 'backpage', body: '' },
          ],
          distributionRows: createDefaultDistributionRows(),
          revisionRows: createDefaultRevisionRows(),
        },
      });
      seq += 1;
      continue;
    }

    if (/\.md$/i.test(file.name) || /\.txt$/i.test(file.name)) {
      let title = nameNoExt;
      const m = /^#\s+(.+)$/m.exec(text);
      if (m) title = m[1].trim();
      const extracted = extractInlineFiguresFromMarkdown(text.trim());
      const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      imported.push({
        id: docId,
        code: fallbackCode,
        title,
        mode: 'Formal Document',
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        draft: {
          docId,
          createdAt: nowIso,
          updatedAt: nowIso,
          activeId: 'ch1',
          cover: createDefaultCover({
            'cov-title': title,
            'cov-id': fallbackCode,
            'cov-status': 'Draft',
          }),
          sections: [
            { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
            { id: 'dist', group: 'front', label: 'Distribution List', type: 'distribution', body: '' },
            { id: 'toc', group: 'front', label: 'Table of Contents', type: 'auto', body: '' },
            {
              id: 'ch1',
              group: 'chapters',
              num: '1',
              label: title,
              type: 'prose',
              body: extracted.markdown || '**1.1.1** Imported content.',
            },
            { id: 'history', group: 'back', label: 'Revision History', type: 'revisions', body: '' },
            { id: 'backpage', group: 'back', label: 'Back Page', type: 'backpage', body: '' },
          ],
          distributionRows: createDefaultDistributionRows(),
          revisionRows: createDefaultRevisionRows(),
          ...(extracted.assets ? { assets: extracted.assets } : {}),
        },
      });
      seq += 1;
      continue;
    }

    errors.push(
      `"${file.name}" has an unsupported file type (use JSON, Markdown, HTML, or TXT: .json, .md, .html, .htm, or .txt).`
    );
  }

  // The workspace notice shows only the first message, so keep these together.
  if (legacyMessages.length) errors.unshift(legacyMessages.join(' '));

  return {
    items: imported,
    errors,
    ...(importedWorkspaceAssets ? { workspaceAssets: importedWorkspaceAssets } : {}),
  };
}

export function prepareRestoredFolios(
  imported: WorkspaceItem[],
  existing: WorkspaceItem[]
): WorkspaceItem[] {
  return separateFolioIds(imported, existing.map((item) => item.id), true);
}

export async function parseImportedFiles(
  files: FileList | File[],
  existingCount: number
): Promise<WorkspaceItem[]> {
  const { items } = await parseImportedFilesDetailed(files, existingCount);
  return items;
}
