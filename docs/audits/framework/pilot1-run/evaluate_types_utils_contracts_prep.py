"""Reproducible read-only pre-execution probe/evaluator for PAGEWORKS-PILOT1-200 Batches 19 & 20.

Covers:
  - Batch 19 (19 rows): all `INV:src/types/pageworks.ts/*` shared type contracts
  - Batch 20 (44 rows): all non-test `INV:src/utils/*` static source & contract rows
    (`storage.ts`, `workspaceImport.ts`, `exportFiles.ts`, `workspaceDefaults.ts`),
    explicitly marking the 1 DOM HTML import row and 3 Chromium download rows as
    `StaticVerifiedNeedsBrowserRuntime` and behavioral runtime rows as
    `StaticVerifiedNeedsUnitRuntime`.

Reads the frozen subject commit `5370befa4c5236036cdce9fa3c8fe098252de9cf` directly via `git show`
without modifying `ledger-frozen.json` or `attempts-draft.json`.
"""

from __future__ import annotations

import glob
import hashlib
import json
import re
import subprocess
from pathlib import Path

SUBJECT_COMMIT = "5370befa4c5236036cdce9fa3c8fe098252de9cf"
SCOPE_DIGEST = "8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf"


def git_show_text(path: str) -> tuple[str, str]:
    raw = subprocess.check_output(["git", "show", f"{SUBJECT_COMMIT}:{path}"])
    return raw.decode("utf-8"), hashlib.sha256(raw).hexdigest()


def extract_block(text: str, decl_pattern: str) -> str:
    m = re.search(decl_pattern, text, re.MULTILINE)
    if not m:
        return ""
    start = m.start()
    tail = text[start:]
    if "{" in tail.splitlines()[0]:
        depth = 0
        out = []
        for line in tail.splitlines():
            out.append(line)
            depth += line.count("{") - line.count("}")
            if depth <= 0 and "{" in "".join(out):
                break
        return "\n".join(out)
    # Type alias up to semicolon
    end = tail.find(";")
    return tail[: end + 1] if end != -1 else tail.splitlines()[0]


def main() -> None:
    repo_root = Path(__file__).resolve().parents[4]
    frozen = json.loads(
        (repo_root / "docs/audits/framework/pilot1-freeze-package/frozen/ledger-frozen.json").read_text(
            encoding="utf-8"
        )
    )
    done: set[str] = set()
    for p in glob.glob(str(repo_root / "docs/audits/framework/pilot1-run/batch-*-results.json")):
        done.update(json.loads(Path(p).read_text(encoding="utf-8")).get("rows", {}).keys())

    # Batch 19: src/types/pageworks.ts (19 rows)
    types_src, types_sha = git_show_text("src/types/pageworks.ts")
    type_specs = {
        "INV:src/types/pageworks.ts/thememode": (r"^export type ThemeMode\b", ["'light'", "'irvantri'", "'dark'", "'system'"]),
        "INV:src/types/pageworks.ts/authoringmode": (r"^export type AuthoringMode\b", ["'Formal Document'", "'16:9 Presentation'"]),
        "INV:src/types/pageworks.ts/documentstatus": (r"^export type DocumentStatus\b", ["'Planned'", "'Draft'", "'In Review'", "'Approved'", "'Sync Required'", "'Deprecated'"]),
        "INV:src/types/pageworks.ts/sectiongroup": (r"^export type SectionGroup\b", ["'front'", "'chapters'", "'back'"]),
        "INV:src/types/pageworks.ts/sectiontype": (r"^export type SectionType\b", ["'form'", "'distribution'", "'auto'", "'prose'", "'revisions'", "'backpage'"]),
        "INV:src/types/pageworks.ts/preflightissue": (r"^export interface PreflightIssue\b", ["msg: string", "standard?: string", "fieldId?: string", "fixType?:", "lineIdx?: number"]),
        "INV:src/types/pageworks.ts/documentsection": (r"^export interface DocumentSection\b", ["id: string", "group: SectionGroup", "type: SectionType", "body: string"]),
        "INV:src/types/pageworks.ts/documentcover": (r"^export interface DocumentCover\b", ["'cov-title': string", "'cov-status': string", "'cov-waiver': boolean", "'cov-waiver-id'?: string", "'cov-waiver-expiry'?: string"]),
        "INV:src/types/pageworks.ts/distributionrow": (r"^export interface DistributionRow\b", ["name: string", "role: string", "org: string"]),
        "INV:src/types/pageworks.ts/revisionrow": (r"^export interface RevisionRow\b", ["version: string", "date: string", "type: string", "summary: string", "approver: string"]),
        "INV:src/types/pageworks.ts/contentssettings": (r"^export interface ContentsSettings\b", ["includeToc: boolean", "tocDepth: string", "includeTof: boolean", "includeLot: boolean"]),
        "INV:src/types/pageworks.ts/backpagesettings": (r"^export interface BackpageSettings\b", ["includeInPdf: boolean", "notice: string", "includeColophon: boolean"]),
        "INV:src/types/pageworks.ts/figureassetmap": (r"^export type FigureAssetMap\b", ["Record<string, string>"]),
        "INV:src/types/pageworks.ts/formaldocumentdraft": (r"^export interface FormalDocumentDraft\b", ["docId: string", "cover: DocumentCover", "sections: DocumentSection[]", "assets?: FigureAssetMap"]),
        "INV:src/types/pageworks.ts/slidelayoutkind": (r"^export type SlideLayoutKind\b", ["'Title Cover'", "'Executive Summary'", "'Two-Column Split'", "'Metric Grid'", "'Comparison Table'", "'Process Timeline'", "'Closing Sign-off'"]),
        "INV:src/types/pageworks.ts/slideitem": (r"^export interface SlideItem\b", ["id: string", "layout: SlideLayoutKind", "body: string", "speakerNotes: string"]),
        "INV:src/types/pageworks.ts/presentationdraft": (r"^export interface PresentationDraft\b", ["docId: string", "status: DocumentStatus", "slides: SlideItem[]"]),
        "INV:src/types/pageworks.ts/workspaceitem": (r"^export interface WorkspaceItem\b", ["id: string", "mode: AuthoringMode", "draft?: FormalDocumentDraft", "presentation?: PresentationDraft"]),
        "INV:src/types/pageworks.ts/confirmdialogconfig": (r"^export interface ConfirmDialogConfig\b", ["title: string", "message: string", "confirmLabel: string", "onConfirm: () => void"]),
    }

    b19_rows = {}
    for r in frozen["rows"]:
        d = r["definition"]
        rid = d["id"]
        if rid in done or not rid.startswith("INV:src/types"):
            continue
        pat, tokens = type_specs[rid]
        block = extract_block(types_src, pat)
        missing = [t for t in tokens if t not in block]
        b19_rows[rid] = {
            "prepStatus": "DraftPass" if block and not missing else "NeedsCheck",
            "expected": d["criterion"]["expectation"],
            "actual": (
                f"Matched exact declaration in src/types/pageworks.ts (sha256={types_sha[:16]}); "
                f"verified all {len(tokens)} required tokens ({', '.join(tokens)})."
                if not missing
                else f"Missing tokens: {missing}"
            ),
            "measurement": f"git show {SUBJECT_COMMIT}:src/types/pageworks.ts",
        }

    # Batch 20: non-test src/utils/* (44 rows)
    utils_files = {}
    for rel in (
        "src/utils/storage.ts",
        "src/utils/workspaceImport.ts",
        "src/utils/exportFiles.ts",
        "src/utils/workspaceDefaults.ts",
    ):
        utils_files[rel] = git_show_text(rel)

    browser_runtime_ids = {
        "INV:src/utils/workspaceImport.ts/html",
        "INV:src/utils/exportFiles.ts/contract-downloadblobfile",
        "INV:src/utils/exportFiles.ts/contract-downloadjsonfile",
        "INV:src/utils/exportFiles.ts/contract-downloadtextfile",
    }

    symbol_checks = {
        "INV:src/utils/storage.ts/doc-identity": ("src/utils/storage.ts", ["saveActiveFormalDraft", "docId"]),
        "INV:src/utils/storage.ts/deck-identity": ("src/utils/storage.ts", ["savePresentationItem", "docId"]),
        "INV:src/utils/storage.ts/prune": ("src/utils/storage.ts", ["saveWorkspaceLibrary", "removeItem"]),
        "INV:src/utils/storage.ts/corrupt": ("src/utils/storage.ts", ["loadWorkspaceLibrary", "CORRUPT_"]),
        "INV:src/utils/storage.ts/quota": ("src/utils/storage.ts", ["checkLocalStorageBudgetForChars", "saveWorkspaceLibrary"]),
        "INV:src/utils/storage.ts/migration": ("src/utils/storage.ts", ["loadWorkspaceLibrary", "docId"]),
        "INV:src/utils/workspaceImport.ts/wrapped": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", "items"]),
        "INV:src/utils/workspaceImport.ts/raw-doc": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", "Formal Document"]),
        "INV:src/utils/workspaceImport.ts/raw-deck": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", "16:9 Presentation"]),
        "INV:src/utils/workspaceImport.ts/wrapped-item": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", "mode"]),
        "INV:src/utils/workspaceImport.ts/markdown": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", ".md"]),
        "INV:src/utils/workspaceImport.ts/text": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", ".txt"]),
        "INV:src/utils/workspaceImport.ts/html": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", "DOMParser"]),
        "INV:src/utils/workspaceImport.ts/mixed": ("src/utils/workspaceImport.ts", ["parseImportedFilesDetailed", "errors"]),
        "INV:src/utils/exportFiles.ts/contract-downloadblobfile": ("src/utils/exportFiles.ts", ["export function downloadBlobFile", "revokeObjectURL"]),
        "INV:src/utils/exportFiles.ts/contract-downloadjsonfile": ("src/utils/exportFiles.ts", ["export function downloadJsonFile", "JSON.stringify"]),
        "INV:src/utils/exportFiles.ts/contract-downloadtextfile": ("src/utils/exportFiles.ts", ["export function downloadTextFile", "downloadBlobFile"]),
        "INV:src/utils/storage.ts/contract-workspace-assets-key": ("src/utils/storage.ts", ["export const WORKSPACE_ASSETS_KEY"]),
        "INV:src/utils/storage.ts/contract-corrupt-draft-backup-key": ("src/utils/storage.ts", ["export const CORRUPT_DRAFT_BACKUP_KEY"]),
        "INV:src/utils/storage.ts/contract-corrupt-assets-backup-key": ("src/utils/storage.ts", ["export const CORRUPT_ASSETS_BACKUP_KEY"]),
        "INV:src/utils/storage.ts/contract-local-storage-quota-chars": ("src/utils/storage.ts", ["export const LOCAL_STORAGE_QUOTA_CHARS"]),
        "INV:src/utils/storage.ts/contract-reportstoragealert": ("src/utils/storage.ts", ["export function reportStorageAlert"]),
        "INV:src/utils/storage.ts/contract-getlocalstoragebudget": ("src/utils/storage.ts", ["export function getLocalStorageBudget"]),
        "INV:src/utils/storage.ts/contract-loadworkspaceassets": ("src/utils/storage.ts", ["export function loadWorkspaceAssets"]),
        "INV:src/utils/storage.ts/contract-saveworkspaceassets": ("src/utils/storage.ts", ["export function saveWorkspaceAssets"]),
        "INV:src/utils/workspaceDefaults.ts/contract-generateuniquecopycode": ("src/utils/workspaceDefaults.ts", ["export function generateUniqueCopyCode"]),
        "INV:src/utils/workspaceDefaults.ts/contract-formattimestamp": ("src/utils/workspaceDefaults.ts", ["export function formatTimestamp"]),
        "INV:src/utils/workspaceDefaults.ts/contract-createdefaultformalsections": ("src/utils/workspaceDefaults.ts", ["export function createDefaultFormalSections"]),
        "INV:src/utils/workspaceDefaults.ts/contract-createdefaultcover": ("src/utils/workspaceDefaults.ts", ["export function createDefaultCover"]),
        "INV:src/utils/workspaceDefaults.ts/contract-createdefaultdistributionrows": ("src/utils/workspaceDefaults.ts", ["export function createDefaultDistributionRows"]),
        "INV:src/utils/workspaceDefaults.ts/contract-createdefaultrevisionrows": ("src/utils/workspaceDefaults.ts", ["export function createDefaultRevisionRows"]),
        "INV:src/utils/workspaceDefaults.ts/contract-createsampleformaldocument": ("src/utils/workspaceDefaults.ts", ["export function createSampleFormalDocument"]),
        "INV:src/utils/workspaceDefaults.ts/contract-createsamplepresentation": ("src/utils/workspaceDefaults.ts", ["export function createSamplePresentation"]),
        "INV:src/utils/workspaceDefaults.ts/contract-buildnewpresentationdraft": ("src/utils/workspaceDefaults.ts", ["export function buildNewPresentationDraft"]),
        "INV:src/utils/workspaceDefaults.ts/contract-buildformaldraftforitem": ("src/utils/workspaceDefaults.ts", ["export function buildFormalDraftForItem"]),
        "INV:src/utils/storage.ts/re-export-buildnewworkspaceitem": ("src/utils/storage.ts", ["buildNewWorkspaceItem", "workspaceDefaults"]),
        "INV:src/utils/storage.ts/re-export-cloneworkspaceitem": ("src/utils/storage.ts", ["cloneWorkspaceItem", "workspaceDefaults"]),
        "INV:src/utils/storage.ts/re-export-createdefaultcover": ("src/utils/storage.ts", ["createDefaultCover", "workspaceDefaults"]),
        "INV:src/utils/storage.ts/re-export-createdefaultdistributionrows": ("src/utils/storage.ts", ["createDefaultDistributionRows", "workspaceDefaults"]),
        "INV:src/utils/storage.ts/re-export-createdefaultformalsections": ("src/utils/storage.ts", ["createDefaultFormalSections", "workspaceDefaults"]),
        "INV:src/utils/storage.ts/re-export-createdefaultrevisionrows": ("src/utils/storage.ts", ["createDefaultRevisionRows", "workspaceDefaults"]),
        "INV:src/utils/storage.ts/dormant-palette-mru-key": ("src/utils/storage.ts", ["PALETTE_MRU_KEY"]),
        "INV:src/utils/storage.ts/dormant-getpalettemru": ("src/utils/storage.ts", ["export function getPaletteMru"]),
        "INV:src/utils/storage.ts/dormant-recordpalettemru": ("src/utils/storage.ts", ["export function recordPaletteMru"]),
    }

    b20_rows = {}
    for r in frozen["rows"]:
        d = r["definition"]
        rid = d["id"]
        if rid in done or not rid.startswith("INV:src/utils") or ".test.ts" in rid:
            continue
        rel, tokens = symbol_checks[rid]
        src_text, src_sha = utils_files[rel]
        missing = [t for t in tokens if t not in src_text]
        if missing:
            status = "NeedsCheck"
        elif rid in browser_runtime_ids:
            status = "StaticVerifiedNeedsBrowserRuntime"
        elif "/re-export-" in rid or "/contract-workspace-assets-key" in rid or "/contract-corrupt-" in rid or "/dormant-palette-mru-key" in rid:
            status = "DraftPass"
        else:
            status = "StaticVerifiedNeedsUnitRuntime"
        b20_rows[rid] = {
            "prepStatus": status,
            "expected": d["criterion"]["expectation"],
            "actual": (
                f"Static source contract verified in {rel} (sha256={src_sha[:16]}); "
                f"confirmed symbols {tokens}."
                if not missing
                else f"Missing symbols in {rel}: {missing}"
            ),
            "measurement": f"git show {SUBJECT_COMMIT}:{rel}",
        }

    def summarize(rows_dict: dict) -> dict:
        c: dict[str, int] = {}
        for v in rows_dict.values():
            c[v["prepStatus"]] = c.get(v["prepStatus"], 0) + 1
        return c

    out_dir = Path(__file__).resolve().parent
    b19_payload = {
        "status": "draft-prep-not-inspector-execution",
        "preparedBy": "Antigravity",
        "subjectCommit": SUBJECT_COMMIT,
        "scopeDigest": SCOPE_DIGEST,
        "counts": summarize(b19_rows),
        "rows": b19_rows,
    }
    b20_payload = {
        "status": "draft-prep-not-inspector-execution",
        "preparedBy": "Antigravity",
        "subjectCommit": SUBJECT_COMMIT,
        "scopeDigest": SCOPE_DIGEST,
        "counts": summarize(b20_rows),
        "rows": b20_rows,
    }
    (out_dir / "batch-19-types-prep.json").write_text(json.dumps(b19_payload, indent=2) + "\n", encoding="utf-8")
    (out_dir / "batch-20-utils-contracts-prep.json").write_text(json.dumps(b20_payload, indent=2) + "\n", encoding="utf-8")
    print(f"Batch 19: {len(b19_rows)} rows, counts={b19_payload['counts']}")
    print(f"Batch 20: {len(b20_rows)} rows, counts={b20_payload['counts']}")


if __name__ == "__main__":
    main()
