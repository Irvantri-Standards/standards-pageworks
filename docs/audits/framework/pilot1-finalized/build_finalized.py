"""Build and validate the single-pass finalized Pilot 1 package (PAGEWORKS-PILOT1-200).

Produces:
  - docs/audits/framework/pilot1-finalized/issue-traces/issue-*.json
  - docs/audits/framework/pilot1-finalized/attestations/*.json
  - docs/audits/2026-12-16-pilot1-targeted-inspection-report.md (TPL-G03-01 + embedded v2ReportFacts)
  - docs/audits/framework/pilot1-finalized/ledger-finalized.json
  - docs/audits/framework/pilot1-finalized/resolver.json
  - docs/audits/framework/pilot1-finalized/trust.json
  - <materialRoot>/ (outside repo: loose Git objects + material .bin files for validate.py --mode finalized)

Preserves docs/audits/framework/pilot1-freeze-package/frozen/ completely untouched.

Usage:
  PYTHONDONTWRITEBYTECODE=1 <python3.13.17> build_finalized.py <materialRoot> [--write-repo]
"""
import copy
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
SD_REPO = REPO.parent / "standards-design"
SCRIPTS = REPO / "scripts" / "inspection"
sys.path.insert(0, str(SCRIPTS))

from inspection_core import (
    VERSION,
    canonical,
    candidate_digest,
    decision_digest,
    digest,
    freeze_payload,
    ledger_digest,
    projection,
    result_digest,
    sha,
    without,
)
from local_trust import identity, references

FW = REPO / "docs" / "audits" / "framework"
FROZEN_DIR = FW / "pilot1-freeze-package" / "frozen"
RUN_DIR = FW / "pilot1-run"
FINAL_DIR = FW / "pilot1-finalized"
REPORT_PATH = REPO / "docs" / "audits" / "2026-12-16-pilot1-targeted-inspection-report.md"

DECIDED_AT = "2026-12-16T13:36:13Z"
ASSESSMENT_TIME = "2026-12-12T00:00:00Z"  # matches frozen ledger policy.assessmentTime
RERUN_COMMIT = "fb69c286200bd04c5a649a86a0e7c812e0091a8a"

# Verified Drive SHA-256 digests for the 9 Batch 18-21 files (moved into private Pilot 1 folder).
BATCH_18_21_DRIVE_SHA256 = {
    "batch-18-scripts-manifest-probe-output.json": "dda897377dbcafde16a2d3148c7f6b670a06e0372a75843992080e53c0bb4b58",
    "batch-18-scripts-manifest-results.json": "2a39d0f1149415d6b21e3c0b6d71011f00fc382443232d9463bed864a30d530b",
    "batch-19-types-probe-output.json": "dc8a86507a2f5a779ba34bbfaccb24417062f690bf607088768afa6eebd34381",
    "batch-19-types-results.json": "189ecb8e036f2ab26cc39b7fc030bbb43f41144796c802186e3b502859bd4cae",
    "batch-20-utils-contracts-probe-output.json": "cd7dcdd396a31e8bae6e906e4538ba83e548db21aec944123a6d24f9b6e13051",
    "batch-20-utils-browser-probe-output.json": "77a3b1a2e6fcb315912a934f2e39ec798dbe27b0b80446e8f95894a53272bb28",
    "batch-20-utils-contracts-results.json": "46b4954d637595eba8a06611bd791da20c22b2ef333aa6ab6aedb9a711312528",
    "batch-21-utils-tests-probe-output.json": "37bdf2052d5282275cb3462c76a636ea5adb679d87134716f9b25081854ef6c2",
    "batch-21-utils-tests-results.json": "e5409542ff3874535010007eeca0e3af8f87c1719f80765b74dc9786e52d8723",
}
BATCH_18_21_LF_FILES = {
    "batch-20-utils-contracts-probe-output.json",
    "batch-20-utils-browser-probe-output.json",
}

SANITIZATION_NOTE = (
    "Synthetic fixture content and loopback 127.0.0.1 requests only; zero personal, credential, or production data."
)
RETENTION_NOTE = (
    "90-day empirical retention trial per standards-pageworks#172 (through 2027-03-11), "
    "then subject to Repository Owner retention disposition."
)

URL_RE = re.compile(r"(?i)(?:\b[a-z][a-z0-9+.-]*://|\b(?:www\.|mailto:|data:|javascript:))")


def strip_urls(text: str) -> str:
    if not text:
        return text
    cleaned = re.sub(r"https?://\S+", "[redacted-url]", text)
    cleaned = re.sub(r"mailto:\S+", "[redacted-mailto]", cleaned)
    return cleaned


def git_blob(repo_path: Path, commit: str, rel_path: str) -> bytes:
    return subprocess.check_output(["git", "-C", str(repo_path), "show", f"{commit}:{rel_path}"])


def git_commit_obj(repo_path: Path, commit: str) -> bytes:
    return subprocess.check_output(["git", "-C", str(repo_path), "cat-file", "commit", commit])


def evidence_bytes(repo_file: str) -> bytes:
    """Return exact Drive-verified bytes for a pilot1-run evidence file on any OS."""
    raw_lf = git_blob(REPO, RERUN_COMMIT, f"docs/audits/framework/pilot1-run/{repo_file}")
    if repo_file in BATCH_18_21_DRIVE_SHA256:
        data = raw_lf if repo_file in BATCH_18_21_LF_FILES else raw_lf.replace(b"\n", b"\r\n")
        assert sha(data) == BATCH_18_21_DRIVE_SHA256[repo_file], (
            f"Drive SHA mismatch for {repo_file}: got {sha(data)} expected {BATCH_18_21_DRIVE_SHA256[repo_file]}"
        )
        return data
    # Batches 01-17 were generated and uploaded to Drive on Linux (exact Git LF bytes).
    return raw_lf


def make_evidence_id(batch: str, repo_file: str) -> str:
    stem = repo_file.rsplit(".", 1)[0]
    safe = re.sub(r"[^A-Za-z0-9._-]+", "-", stem)
    return f"EV-B{batch}-{safe}"[:180]


def make_attempt_id(row_id: str) -> str:
    return f"{row_id}-a1"


ISSUE_SPECS = {
    229: {
        "issueNumber": 229,
        "findingId": "PW-INSP-20261207-F03",
        "title": "Document gutter insert trigger is clipped below 640 px",
        "closedAt": "2026-12-12T05:15:22Z",
        "fixPr": 269,
        "fixMergeCommit": "a037c940c06ad2d5a1ca9d81b177389cb79d5323",
        "fixAuthorPlatform": "Claude (Code / Web)",
        "rows": ["R01-F03/gutter:a"],
        "violatedClause": "D02 (v2.1.0) §5.1.2 / B04 (v1.3.0) §5.1.1",
        "severity": "Major",
        "priority": "Required",
        "defectClass": "Clipping & Overflow",
        "dueDate": "2027-01-01",
        "affectedItem": "src/components/DocumentSectionPanels.tsx (#btn-slash-trigger)",
        "rerunSummary": "PAGEWORKS-PILOT1-RERUN-10 (Antigravity, pinned main 9152a50, PR #311 fb69c28): 320px rect=[16,435,24,24] ok=true; 390px rect=[16,360,24,24] ok=true; 639px rect=[16,288,24,24] ok=true; 640px rect=[4,296,24,24] ok=true; Enter opens menu at all 4 widths.",
    },
    230: {
        "issueNumber": 230,
        "findingId": "PW-INSP-20261207-O03",
        "title": "Skip link: Document focus stays on body and the Deck has none",
        "closedAt": "2026-12-12T05:13:55Z",
        "fixPr": 268,
        "fixMergeCommit": "580a7c2212efcdde741087fb05bf44b80f14ded9",
        "fixAuthorPlatform": "Claude (Code / Web)",
        "rows": [
            "R01-O03/skip:a",
            "S01-skip/document-activate:a",
            "S01-skip/deck-visible:a",
            "S01-skip/deck-activate:a",
        ],
        "violatedClause": "D02 (v2.1.0) §5.1.3 / D04 (v2.0.0) §5.2.4",
        "severity": "Major",
        "priority": "Required",
        "defectClass": "Accessibility & Focus",
        "dueDate": "2027-01-01",
        "affectedItem": "src/components/DocumentEditor.tsx, src/components/PresentationEditor.tsx, src/utils/skipLink.ts",
        "rerunSummary": "PAGEWORKS-PILOT1-RERUN-10 (Antigravity, pinned main 9152a50, PR #311 fb69c28): 4/4 Pass — first Tab reveals Skip to writing surface with solid 2px :focus-visible in both Document and Deck; Enter focuses MAIN#writing-surface (insideMain=true) while preserving route hash.",
    },
    248: {
        "issueNumber": 248,
        "findingId": "PW-INSP-20261207-S07",
        "title": "Deck status select does not commit on the first ArrowDown at 390 px",
        "closedAt": "2026-12-12T05:33:06Z",
        "fixPr": 270,
        "fixMergeCommit": "f3f1b877d763d76238dfb392f5c41d142e52787e",
        "fixAuthorPlatform": "Claude (Code / Web)",
        "rows": ["S07-primitives/deck-status-select:a"],
        "violatedClause": "D03 (v2.2.0) §5.2.6 / D04 (v2.0.0) §5.2.1",
        "severity": "Major",
        "priority": "Required",
        "defectClass": "Accessibility & Focus",
        "dueDate": "2027-01-01",
        "affectedItem": "src/components/CustomSelect.tsx (Deck status listbox)",
        "rerunSummary": "PAGEWORKS-PILOT1-RERUN-10 (Antigravity, pinned main 9152a50, PR #311 fb69c28): wide 1440x900 open=true, select=1/1 (Draft->In Review), escape=true; compact 390x844 open=true, select=5/5 consecutive trials (Draft->In Review), escape=true.",
    },
    255: {
        "issueNumber": 255,
        "findingId": "PW-INSP-20261207-X01-SIGNOFF",
        "title": "Sign-off preflight check cites E05 §5.8 instead of §5.5.7",
        "closedAt": "2026-12-12T05:12:10Z",
        "fixPr": 266,
        "fixMergeCommit": "eedb66558242569ee5ec309949369d21d7de4b85",
        "fixAuthorPlatform": "Claude (Code / Web)",
        "rows": ["X01-rule/signoff-engine:a", "X01-rule/signoff-panel:a"],
        "violatedClause": "E05 (v2.0.0) §5.5.7",
        "severity": "Major",
        "priority": "Required",
        "defectClass": "Normative Preflight Citations",
        "dueDate": "2027-01-01",
        "affectedItem": "src/utils/preflight.ts (Sign-Off Block clause citation)",
        "rerunSummary": "PAGEWORKS-PILOT1-RERUN-10 (Antigravity, pinned main 9152a50, PR #311 fb69c28): 2/2 Pass — both missing-Name and missing-Role triggers emit ch3:E05 §5.5.7 in engine and live Preflight panel; paired control clean.",
    },
    275: {
        "issueNumber": 275,
        "findingId": "PW-INSP-20261207-X01-TABLE",
        "title": "Preflight cites E05 §5.5 for the table Source and blank-cell checks; the clauses are §5.4.6 and §5.4.5",
        "closedAt": "2026-12-12T10:28:47Z",
        "fixPr": 280,
        "fixMergeCommit": "5c9a992744aff24a729bce91dbc1e7189177a323",
        "fixAuthorPlatform": "Claude (Code / Web)",
        "rows": ["X01-rule/table-source-engine:a", "X01-rule/table-empty-cell-engine:a"],
        "violatedClause": "E05 (v2.0.0) §5.4.5 & §5.4.6",
        "severity": "Major",
        "priority": "Required",
        "defectClass": "Normative Preflight Citations",
        "dueDate": "2027-01-01",
        "affectedItem": "src/utils/preflight.ts (Table Source & blank-cell clause citations)",
        "rerunSummary": "PAGEWORKS-PILOT1-RERUN-10 (Antigravity, pinned main 9152a50, PR #311 fb69c28): 2/2 Pass — frozen trigger fixtures emit ch1:E05 §5.4.6 (missing Source) and ch1:E05 §5.4.5 (blank data cell); paired controls clean.",
    },
}

FINDING_TO_ISSUE = {spec["findingId"]: num for num, spec in ISSUE_SPECS.items()}


def build_report_markdown(report_facts: dict) -> bytes:
    facts_json = canonical(report_facts).decode("utf-8")
    md = f"""---
template: TPL-G03-01
governed_by: G03 (v1.0)
inspection_id: "PW-INSP-20261216-01"
activity: Inspection
subject_type: Product
subject_profile: repository
date: "2026-12-16"
status: Closed
inspected_ref: "5370befa4c5236036cdce9fa3c8fe098252de9cf"
inspector: "Claude (Code / Web) (Batches 01-17) / Antigravity (Batches 18-21, ADR 0041)"
inspection_reviewer: Hary Irfantri
approver: Hary Irfantri
cadence: annually
next_review: "2027-12-16"
release_recommendation: Proceed
draft_pilot: false
---

# Standards Pageworks Pilot 1 Targeted Inspection (`PAGEWORKS-PILOT1-200`) — Inspection Report

## 1. Metadata

| Field | Value |
| :--- | :--- |
| **Inspection ID** | `PW-INSP-20261216-01` (Run `PAGEWORKS-PILOT1-200`) |
| **Activity** | `Inspection` |
| **Subject Profile** | `Repository-Backed` |
| **Subject Type** | `Product` |
| **Subjects** | **Standards Pageworks** (`Irvantri-Standards/standards-pageworks`) targeted Pilot 1 tranche (`562` frozen rows across Workspace, Document Editor, Presentation Editor, Preflight/PDF export, types, utilities, and CI/manifest gates) |
| **Date** | `2026-12-16` |
| **Status** | `Closed` (all `5` Pilot 1 findings closed on `2026-12-16` with independent `G03 §5.7.5` closure evidence from `PAGEWORKS-PILOT1-RERUN-10` on `9152a50`, PR `#311` / `fb69c28`) |
| **Inspected commit / version** | `5370befa4c5236036cdce9fa3c8fe098252de9cf` (frozen Pilot 1 subject); independent closure re-run on `9152a50bf677cff0d19a719b69946ec4f17f0723` (`fb69c28`) |
| **Inspector** | `Claude (Code / Web)` (Batches `01–17`, `282` rows) and `Antigravity` (Batches `18–21`, `280` rows, appointed under [ADR 0041](../adr/0041-pilot1-antigravity-execution-and-decisions.md); frozen ledger principal `claude-pageworks-200-inspector` preserved for scope digest `8cef6dd0…`) |
| **Inspection Reviewer** | Hary Irfantri (`owner-pageworks-200-reviewer`, per [ADR 0030](../adr/0030-pilot1-freeze-roles-follow-self-re-review.md) and `G03 §5.7.6`) |
| **Approver** | Hary Irfantri (`haryirfantri`, Repository Owner) |
| **Inspection cadence** | `annually` (declared in `AGENTS.md` Conformance block; registered in `standards-design/08_Tools/product-inspections.json`) |
| **Next review** | `2027-12-16` |
| **Draft pilot** | `false` — conforming targeted inspection under `G03 (v1.1.0)`, `ADR 0024`, `ADR 0026`, `ADR 0030`, and `ADR 0041` (`Irvantri-Standards/standards-pageworks#200`) |
| **Scope in** | `562` applicable rows (`227` mandatory, `335` non-mandatory) frozen at scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf`: `X02` export (`17`), PDF geometry/finish (`21`), export/Preflight components (`21`), `R01` labels/keyboard (`15`), `S07` dialogs/search/focus/select (`44`), `X01` body/deck/structure/cover/fixture/gate rules (`128`), `C04` offline/cache-update/provenance (`10`), `S01`–`S03` runtime/storage/import (`25`), CI/static/E2E gates (`2`), scripts/workflow/manifest (`18`), `src/types/pageworks.ts` (`19`), `src/utils/*` contracts (`44`), and `src/utils/*.test.ts` unit-test assertions (`198`) |
| **Scope out** | Remaining `2,460` applicable non-selected rows from the `3,022`-row reviewed baseline (`PR #198`, all listed in `outsideTrancheDefinitions`) plus `25` not-applicable rows; live screen-reader assistive-technology sessions (`H01 §5.8.1`); non-Chromium rendering engines |

## 2. Method

* **Subjects inspected:** Frozen Pageworks commit `5370befa4c5236036cdce9fa3c8fe098252de9cf` built in isolated detached worktrees with `dist/build-info.json` manifest verification; independent post-fix closure re-run (`PAGEWORKS-PILOT1-RERUN-10`, `#310` / `#311`) executed on pinned `main` commit `9152a50bf677cff0d19a719b69946ec4f17f0723` (`dist/build-info.json` SHA-256 `10541204a8706a47ca03c9c86f3204b44ab58d470c6963bc50aefc22d4b0810c`).
* **Applicable environments:** Viewports `1440×900`, `768×1024`, `640×844`, `639×844`, `480×640`, `479×640`, `390×844`, `360×640`, `359×640`, and `320×844`; themes `Light`, `Irvantri`, and `Dark`; keyboard and pointer input; offline Service Worker reload and cache-update transition; A4 Digital/Press and 16:9 Deck PDF export.
* **Interfaces and states:** Workspace Home (`Launchpad`, `Folios`, `Figures`, sticky search, import/export, status/format/sort selects), `DocumentEditor` (`Cover`, `Outline`, `Structured Panels`, `Preflight`, `Export`, gutter slash trigger, `Figure manager`, skip link), `PresentationEditor` (`Deck` metadata, `Slide` editor, `Preflight`, `Export`, skip link), pure utility modules (`src/utils/*.ts`), type contracts (`src/types/pageworks.ts`), and repository verification scripts.
* **Samples and fixtures:** `61` pinned synthetic fixtures from `docs/audits/framework/pilot1-freeze-package/fixtures/` and `pilot1-*-inputs/` (`workspace-roundtrip.pageworks.json`, `approved-document.pageworks.json`, `approved-deck.pageworks.json`, paired trigger/control preflight fixtures, `t4-synthetic-folio-1..6.md`, and synthetic HTML/JSON/UTF-8 import inputs). Zero personal or production data.
* **Tools and versions:**
  * Batches `01–17` (`Claude (Code / Web)`): Linux x86_64, `Node v22.24.0`, `tsx 4.23.15`, `pdf-lib 1.17.1`, headless Chromium `156.0.8078.79` via Playwright, `axe-core 4.14.1` (Batch 17 isolated install).
  * Batches `18–21` & `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, disclosed per `ADR 0026 E5` & `ADR 0041`): Windows x64 (`win32 x64`), checksum-verified `Node v22.24.0`, pinned `bun@1.4.5`, locked `tsx 4.23.15`, `pdf-lib 1.17.1`, and headless Chrome `159.0.8154.58` via `playwright-core`.
  * Contract validation: exact `Python 3.13.17` (`jsonschema 4.26.0`, `attrs 26.1.0`, `jsonschema-specifications 2025.9.1`, `referencing 0.37.0`, `rpds-py 2026.9.1`), running `scripts/inspection/validate.py --mode finalized` with `0` diagnostics.
* **Sampling strategy and limitations:**
  * Exhaustive execution of all `562 / 562` targeted Pilot 1 rows (`551 Pass`, `10 Fail`, `1 Blocked`, `0 Pending`).
  * `C04-provenance:a` (`mandatory: true`, `criticality: high`) is recorded honestly as `Blocked` because frozen subject `5370befa` was a docs/audit-only commit outside `.github/workflows/live-smoke.yml` push paths, so no live-smoke run existed for `5370befa`. Under `ADR 0041` Decision 3, the Repository Owner accepted CI `verify` run `48742284034` plus local `dist/build-info.json` and git-path proof as an ADR 0026 evidence-gap disposition without re-freezing. Under `scripts/inspection/semantics.py`, a mandatory high-criticality `Blocked` row sets the `0.2.0-pilot` schema field `finalization.assurance` to `Insufficient` (explained verbatim in `assuranceRationale`).
  * Single browser engine family (Chromium/Chrome); no live screen-reader assistive-technology user sessions (`H01 §5.8.1`).
  * Execution evidence (`48` synthetic files across Batches `01–21`) is stored in the Repository Owner's private owner-only Google Drive store (`inheritedPermissionsDisabled: true`, zero sharing links) with exact SHA-256 verification and `90`-day retention trial per `standards-pageworks#172` (through `2027-03-11`).
* **Evaluator expertise:** Automated browser/DOM, PDF-box, preflight-engine, TypeScript, and unit-test inspection executed by AI Inspectors (`Claude (Code / Web)` and `Antigravity`), with independent post-fix closure execution by `Antigravity` (`G03 §5.7.5`) and final review/approval by Repository Owner (`Hary Irfantri`).
* **Profile clauses marked N/A:** None — `standards-pageworks` is in the `Repository-Backed` and `Deployed-App` profiles; all `G03 (v1.1.0)` clauses apply.

## 3. Criteria Catalog

| Criterion source | Version | Normative status | Scope of application |
| :--- | :--- | :--- | :--- |
| `A04` | `v1.3.0` | `Approved` | Severity tiers (`§5.2.1`), objective closure evidence (`§5.2.3`), waivers (`§5.4`) |
| `B02` | `v2.3.0` | `Approved` | Semantic color pairings and Dark surface contrast (`§5.7`) |
| `B04` | `v1.3.0` | `Approved` | `4 px` spacing grid (`§5.1.1`) and compact layout spacing (`§5.1.5`) |
| `C02` | `v1.4.0` | `Approved` | Controlled document status & nomenclature rules (`§5.4.1`, `§5.5`) |
| `D02` | `v2.1.0` | `Approved` | `320 px` reflow floor (`§5.1.2`), skip links (`§5.1.3`), shell chrome parity (`§5.4.1`) |
| `D03` | `v2.2.0` | `Approved` | Label associations (`§5.2.1`), custom listbox keyboard contract (`§5.2.6`), dialogs (`§5.6.1`) |
| `D04` | `v2.0.0` | `Approved` | Keyboard accessibility (`§5.2.1`) and solid `2 px` `:focus-visible` outlines (`§5.2.4`) |
| `D05` | `v1.1.0` | `Approved` | Generated output and export integrity |
| `E01` | `v2.7.1` | `Approved` | Formal A4 document layout, cover rules, page geometry (`±0.5 mm` tolerance, `§5.4.5`) |
| `E03` | `v2.1.0` | `Approved` | Print/Press PDF bleed (`3 mm`), crop marks, MediaBox/TrimBox geometry (`ADR 0026`, `OWNER-DECISIONS.md`) |
| `E04` | `v2.1.0` | `Approved` | 16:9 Presentation layout, headline/line/footer preflight rules (`§5.2.1`–`§5.2.4`) |
| `E05` | `v2.0.0` | `Approved` | Document body elements, table blank-cell (`§5.4.5`), table `Source:` (`§5.4.6`), Sign-Off Block (`§5.5.7`) |
| `G01` | `v4.3.0` | `Approved` | Workflow, attribution, Risk Classes, repository-first delivery (`§5.5.11`), self-re-review (`§5.5.9`) |
| `G02` | `v2.0.0` | `Approved` | Build manifest (`§5.3.1`), live smoke, and deploy provenance |
| `G03` | `v1.1.0` | `Approved` | Inspection method, 18-field finding schema (`§5.5.5`), independent closure (`§5.7.5`), self-re-review (`§5.7.6`), release matrix (`§5.11.4`) |
| `H01` | `v2.0.0` | `Approved` | PR-blocking verification gates, bundle budgets (`§5.5.2`), manual spot checks (`§5.8.1`) |
| `H02` | `v2.0.0` | `Approved` | Agent access controls, untrusted input (`§5.4`), Owner Authorization (`§5.8.3`) |
| `Pageworks Subject-Local` | `5370befa` | `Subject-local` | `ARCHITECTURE.md`, `DESIGN.md`, `GLOSSARY.md`, `src/utils/preflight.ts`, `scripts/check-static.mjs`, `scripts/e2e/verify-pageworks.mjs` |

## 4. Summary

All **`562 / 562`** frozen Pilot 1 rows executed across 21 batches: **`551 Pass`**, **`10 Fail`**, **`1 Blocked`** (`C04-provenance:a`, with Owner `ADR 0041` Decision 3 gap acceptance), **`0 Pending`**. The `10` Fail rows against frozen subject `5370befa` consolidated into **`5` `Required` (`Major` `Non-Conformity`) findings** (`0 Blocking`, `0 Advisory`). All `5` defects were remediated on `main` by `Claude (Code / Web)` (`#266`, `#268`, `#269`, `#270`, `#280`) and independently re-verified **`10 / 10 Pass` (`0 Fail`, `0 pageErrors`)** by `Antigravity` in `PAGEWORKS-PILOT1-RERUN-10` (`#310`, PR `#311` merged `fb69c28`). With Repository Owner (`Approver` / `Inspection Reviewer`) closure confirmation recorded for all `5` findings (`G03 §5.7.5`, `§5.11.1`), `0` findings remain open.

| Priority | Count | Open | Closed |
| :--- | ---: | ---: | ---: |
| `Blocking` | `0` | `0` | `0` |
| `Required` | `5` | `0` | `5` |
| `Advisory` | `0` | `0` | `0` |

| Defect Class | Count |
| :--- | ---: |
| `Clipping & Overflow` | `1` |
| `Accessibility & Focus` | `2` |
| `Normative Preflight Citations` | `2` |

**Classification:** Non-conformities `5` · Observations `0`

**Release / promotion recommendation:** `Proceed` *(derived deterministically from `G03 §5.11.4`: `0` open findings; all `5` findings are `Closed` with independent `Measured` closure evidence from `PAGEWORKS-PILOT1-RERUN-10` on `9152a50` / `fb69c28`; Pilot 1 `0.2.0-pilot` ledger `assurance` is recorded as `Insufficient` solely due to mandatory high-criticality `C04-provenance:a` being `Blocked` on docs-only subject `5370befa`, covered by Owner `ADR 0041` Decision 3 gap acceptance).*

## 5. Findings

### 5.1 Full Finding Records (Blocking, Required, and Non-Conformities)

#### PW-INSP-20261207-F03 — Document gutter insert trigger clipped below 640 px

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-F03` |
| **Affected Item** | `src/components/DocumentSectionPanels.tsx` (`#btn-slash-trigger`) |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.1.2 / B04 (v1.3.0) §5.1.1` (`R01-F03/gutter:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Clipping & Overflow` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 04) |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#269` (merged `a037c940c06ad2d5a1ca9d81b177389cb79d5323`, closes `#229`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `320px rect=[16,435,24,24] ok=true`, `390px rect=[16,360,24,24] ok=true`, `639px rect=[16,288,24,24] ok=true`, `640px rect=[4,296,24,24] ok=true`; Enter opens menu (`aria-expanded="true"`, `menu=1`) at all 4 widths |
| **Automation Gap** | `Yes — check T4-GUTTER-CLIP, workflow e2e.yml (PR-blocking), criterion #btn-slash-trigger rect inside viewport and clipping ancestors at 320/390/639/640 px` |

**Observed behavior.** Below `640 px` viewport width on frozen subject `5370befa`, `#btn-slash-trigger` sat at `-left-7`, placing its left edge at `x = -12` outside the viewport and clipping ancestors at `320`, `390`, and `639 px`.

**Evidence — Result.** On `5370befa`: `x = -12` (clipped) at `320`, `390`, `639 px`; `x = 4` (fits) at `640 px`. On fixed `9152a50`: `x = 16` (`ok=true`) at `320`, `390`, `639 px`; `x = 4` (`ok=true`) at `640 px`.

**Evidence — Method.** Batch 04 `probe-labels.cjs` (`Node v22.24.0`, Chromium `156.0.8078.79`); independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `src/components/DocumentSectionPanels.tsx` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Open Approved Document at `320×844`, `390×844`, `639×844`, and `640×844`; focus `#writing-surface textarea`; measure `#btn-slash-trigger` `getBoundingClientRect()` against viewport and clipping ancestors and press `Enter`.

**Recommended fix.** Remediated in PR `#269` (`a037c94`): reserve container gutter padding (`pl-7`) and place trigger at `left-0` below `sm` (`640 px`).

#### PW-INSP-20261207-O03 — Skip link fails to move focus in Document and is absent in Deck

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-O03` |
| **Affected Item** | `src/components/DocumentEditor.tsx`, `src/components/PresentationEditor.tsx`, `src/utils/skipLink.ts` |
| **Violated Clause / Check ID** | `D02 (v2.1.0) §5.1.3 / D04 (v2.0.0) §5.2.4` (`R01-O03/skip:a`, `S01-skip/document-activate:a`, `S01-skip/deck-visible:a`, `S01-skip/deck-activate:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Accessibility & Focus` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batches 04 & 16) |
| **Protected / Finalized Area** | `No` (fix PR `#268` added E2E regression under R2 path `scripts/e2e/verify-pageworks.mjs` with Owner R2 review/merge) |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#268` (merged `580a7c2212efcdde741087fb05bf44b80f14ded9`, closes `#230`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `4 / 4 Pass` — first Tab reveals `Skip to writing surface` (`visible=true`, `focusVisible=true`, `outline: solid 2px`) in both Document and Deck; Enter focuses `MAIN#writing-surface` (`insideMain=true`) and preserves route hash (`#doc/...`, `#deck/...`) |
| **Automation Gap** | `No — landed in PR #268 (verifySkipLink in scripts/e2e/verify-pageworks.mjs, e2e.yml PR-blocking + src/utils/skipLink.test.ts in ci.yml)` |

**Observed behavior.** On frozen subject `5370befa`, activating Document's skip link left focus on `BODY` and mutated the hash to `#writing-surface`, while Presentation Editor had no skip link in the DOM.

**Evidence — Result.** On `5370befa`: Document `afterEnter = BODY (insideMain=false, hash=#writing-surface)`; Deck `linkPresentInDom = false`. On fixed `9152a50`: both editors expose first-stop skip link (`outline: solid 2px`) and move focus to `MAIN#writing-surface` while preserving route hash.

**Evidence — Method.** Batches 04 & 16 (`probe-labels.cjs`, `probe-keyboard-runtime.cjs`, Chromium `156.0.8078.79`); independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `DocumentEditor.tsx` & `PresentationEditor.tsx` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Open Document and Deck routes at `1440×900`, press `Tab` from `document.body`, verify skip link visibility and `:focus-visible` outline, then press `Enter` and inspect `document.activeElement` and `location.hash`.

**Recommended fix.** Remediated in PR `#268` (`580a7c2`) with shared `activateSkipLink` helper, `tabIndex={{-1}}` on `main#writing-surface`, Deck skip link, unit tests, and PR-blocking E2E assertion.

#### PW-INSP-20261207-S07 — Deck status select fails to commit on first ArrowDown + Enter at 390 px

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-S07` |
| **Affected Item** | `src/components/CustomSelect.tsx` (`button[aria-label="Deck status"]`) |
| **Violated Clause / Check ID** | `D03 (v2.2.0) §5.2.6 / D04 (v2.0.0) §5.2.1` (`S07-primitives/deck-status-select:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Accessibility & Focus` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 06) |
| **Protected / Finalized Area** | `No` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#270` (merged `f3f1b877d763d76238dfb392f5c41d142e52787e`, closes `#248`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `wide (1440×900)` `open=true`, `select=1/1 (Draft->In Review)`, `escape=true`; `compact (390×844)` `open=true`, `select=5/5 consecutive trials (Draft->In Review)`, `escape=true` |
| **Automation Gap** | `Yes — check S07-SELECT-KEYBOARD-390, workflow e2e.yml (PR-blocking), criterion compact 390x844 CustomSelect Enter+ArrowDown+Enter commits option without synthetic hover reset` |

**Observed behavior.** At `390×844` on frozen subject `5370befa`, opening the Deck status listbox under a still pointer fired a synthetic `mouseenter` on the underlying option, resetting the highlight moved by `ArrowDown` so `Enter` closed the listbox without changing `Draft`.

**Evidence — Result.** On `5370befa`: `3 / 3` compact runs stayed `Draft`. On fixed `9152a50`: `5 / 5` compact runs and `1 / 1` wide run committed `Draft -> In Review`.

**Evidence — Method.** Batch 06 `probe-select.cjs` (Chromium `156.0.8078.79`); independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `src/components/CustomSelect.tsx` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Open Deck editor at `390×844`, open compact left drawer → `Deck properties` → `Edit deck metadata`, focus `Deck status`, press `Enter`, `ArrowDown`, `Enter`, and inspect trigger label.

**Recommended fix.** Remediated in PR `#270` (`f3f1b87`): track pointer movement via `onMouseMove` only when `movementX` or `movementY` is non-zero.

#### PW-INSP-20261207-X01-SIGNOFF — Sign-off preflight check cites `E05 §5.8` instead of `E05 §5.5.7`

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-X01-SIGNOFF` |
| **Affected Item** | `src/utils/preflight.ts` (Sign-Off Block preflight rule) |
| **Violated Clause / Check ID** | `E05 (v2.0.0) §5.5.7` (`X01-rule/signoff-engine:a`, `X01-rule/signoff-panel:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Normative Preflight Citations` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 08) |
| **Protected / Finalized Area** | `Yes — R2 path src/utils/preflight.ts; Owner R2 review & merge on PR #266` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#266` (merged `eedb66558242569ee5ec309949369d21d7de4b85`, closes `#255`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2 / 2 Pass` — both missing-Name and missing-Role triggers emit `ch3:E05 §5.5.7|Sign-off block entry must specify both Name and Role.` in engine and live Preflight panel; paired control clean |
| **Automation Gap** | `No — landed in PR #266 (unit test in src/utils/preflight.test.ts, ci.yml verify PR-blocking)` |

**Observed behavior.** On frozen subject `5370befa`, an incomplete Sign-Off Block correctly raised the error message but cited `E05 §5.8` instead of `E05 §5.5.7`.

**Evidence — Result.** On `5370befa`: clause tag `E05 §5.8`. On fixed `9152a50`: clause tag `E05 §5.5.7` in both engine output and live Preflight panel for both triggers; paired control clean.

**Evidence — Method.** Batch 08 `probe-body.mjs`; independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, `tsx 4.23.15`, Chrome `159.0.8154.58`).

**Evidence — Subject.** `src/utils/preflight.ts` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Inject missing-Name and missing-Role `signoff` blocks into Chapter 3 of `workspace-roundtrip.pageworks.json`; evaluate `runDocumentPreflight` and inspect `#pw-doc-preflight-panel`.

**Recommended fix.** Remediated in PR `#266` (`eedb665`) with unit test pinning `E05 §5.5.7`.

#### PW-INSP-20261207-X01-TABLE — Table Source and blank-cell preflight checks cite `E05 §5.5` instead of `E05 §5.4.6` / `§5.4.5`

| Field | Value |
| :--- | :--- |
| **Finding ID** | `PW-INSP-20261207-X01-TABLE` |
| **Affected Item** | `src/utils/preflight.ts` (Table Source & blank data cell preflight rules) |
| **Violated Clause / Check ID** | `E05 (v2.0.0) §5.4.5 & §5.4.6` (`X01-rule/table-source-engine:a`, `X01-rule/table-empty-cell-engine:a`) |
| **Severity** | `Major` |
| **Classification** | `Non-Conformity` |
| **Priority** | `Required` |
| **Defect Class** | `Normative Preflight Citations` |
| **Evidence Grade** | `Measured` |
| **Assigned Owner** | Hary Irfantri (remediated by `Claude (Code / Web)`) |
| **Due Date** | `2027-01-01` |
| **Status** | `Closed` |
| **Inspection ID & Scope Reference** | `PW-INSP-20261216-01` (`PAGEWORKS-PILOT1-200`, Batch 15) |
| **Protected / Finalized Area** | `Yes — R2 path src/utils/preflight.ts; Owner R2 review & merge on PR #280` |
| **Remediation PR** | `Irvantri-Standards/standards-pageworks#280` (merged `5c9a992744aff24a729bce91dbc1e7189177a323`, closes `#275`) |
| **Closure Evidence** | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2 / 2 Pass` — frozen trigger fixtures emit `ch1:E05 §5.4.6|Table 1 is missing a Source: line underneath.` and `ch1:E05 §5.4.5|Table 1 row 1, column 2 is blank (use "—" if not applicable).`; paired controls clean |
| **Automation Gap** | `No — landed in PR #280 (unit test in src/utils/preflight.test.ts, ci.yml verify PR-blocking)` |

**Observed behavior.** On frozen subject `5370befa`, the missing-Source and blank-data-cell table checks raised the expected messages but cited `E05 §5.5` instead of `E05 §5.4.6` and `E05 §5.4.5`.

**Evidence — Result.** On `5370befa`: both cited `E05 §5.5`. On fixed `9152a50`: missing-Source cites `E05 §5.4.6`, blank-cell cites `E05 §5.4.5`; paired controls clean.

**Evidence — Method.** Batch 15 `probe-fixture-rules.mjs`; independent re-run `probe-rerun-10.mjs` (`Node v22.24.0`, `tsx 4.23.15`).

**Evidence — Subject.** `src/utils/preflight.ts` at `5370befa` (Fail) and `9152a50` (Pass).

**Reproduction.** Run `runDocumentPreflight` against frozen `table-source-{{trigger,control}}.pageworks.json` and `table-empty-cell-{{trigger,control}}.pageworks.json`.

**Recommended fix.** Remediated in PR `#280` (`5c9a992`) with unit test pinning `E05 §5.4.6` and `E05 §5.4.5`.

### 5.2 Advisory Observations Summary

None.

## 6. Protected & Finalized Areas

| Finding ID | Item | Authorization required | Protected-Area Authorization reference | Status |
| :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F03` | `src/components/DocumentSectionPanels.tsx` | No | `N/A` | `Closed` |
| `PW-INSP-20261207-O03` | `DocumentEditor.tsx`, `PresentationEditor.tsx`, `scripts/e2e/verify-pageworks.mjs` | Yes (R2 path `scripts/e2e/`) | Repository Owner R2 review & merge on PR `#268` (`580a7c2`) | `Closed` |
| `PW-INSP-20261207-S07` | `src/components/CustomSelect.tsx` | No | `N/A` | `Closed` |
| `PW-INSP-20261207-X01-SIGNOFF` | `src/utils/preflight.ts` | Yes (R2 path) | Repository Owner R2 review & merge on PR `#266` (`eedb665`) | `Closed` |
| `PW-INSP-20261207-X01-TABLE` | `src/utils/preflight.ts` | Yes (R2 path) | Repository Owner R2 review & merge on PR `#280` (`5c9a992`) | `Closed` |

## 7. Remediation Plan

| PR / Task | Closes findings | Risk Class | Protected-Area Authorization | Manual verification | Acceptance criteria |
| :--- | :--- | :--- | :--- | :--- | :--- |
| PR `#269` (`a037c94`, merged) | `PW-INSP-20261207-F03` | `R1` | `No` | `N/A` | `#btn-slash-trigger` lies inside viewport and clipping ancestors at `320`, `390`, `639`, `640 px` and opens menu on `Enter` |
| PR `#268` (`580a7c2`, merged) | `PW-INSP-20261207-O03` | `R2` | `Yes — Owner R2 review/merge` | `H01 §5.8.1` screen-reader spot check deferred | First Tab reveals skip link (`solid 2px`) and Enter moves focus to `MAIN#writing-surface` preserving route hash in Document & Deck |
| PR `#270` (`f3f1b87`, merged) | `PW-INSP-20261207-S07` | `R1` | `No` | `N/A` | `Enter`, `ArrowDown`, `Enter` on Deck status select commits option reliably at `1440×900` and `390×844` |
| PR `#266` (`eedb665`, merged) | `PW-INSP-20261207-X01-SIGNOFF` | `R2` | `Yes — Owner R2 review/merge` | `N/A` | Incomplete Sign-Off Block emits `E05 §5.5.7` in engine and live Preflight panel |
| PR `#280` (`5c9a992`, merged) | `PW-INSP-20261207-X01-TABLE` | `R2` | `Yes — Owner R2 review/merge` | `N/A` | Missing table Source cites `E05 §5.4.6` and blank table data cell cites `E05 §5.4.5` |

## 8. Automation Gaps

| Finding ID | Machine-detectable | Proposed check ID | Target workflow | Pass/fail criterion | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F03` | `Yes` | `T4-GUTTER-CLIP` | `e2e.yml` (`PR`-blocking) | Fail if `#btn-slash-trigger` rect overflows viewport or clipping ancestors at `320`/`390`/`639`/`640 px` | `Proposed` (carried forward per `G03 §5.10.6`) |
| `PW-INSP-20261207-O03` | `Yes` | `A11Y-SKIP-LINK` | `e2e.yml` & `ci.yml` (`PR`-blocking) | Fail if skip link is missing, lacks `2px` solid ring, or fails to focus `#writing-surface` | `Landed` (PR `#268`) |
| `PW-INSP-20261207-S07` | `Yes` | `S07-SELECT-KEYBOARD-390` | `e2e.yml` (`PR`-blocking) | Fail if `Enter` + `ArrowDown` + `Enter` on compact `CustomSelect` fails to commit option | `Proposed` (carried forward per `G03 §5.10.6`) |
| `PW-INSP-20261207-X01-SIGNOFF` | `Yes` | `PREFLIGHT-SIGNOFF-CLAUSE` | `ci.yml` (`PR`-blocking) | Fail if incomplete Sign-Off Block does not cite `E05 §5.5.7` | `Landed` (PR `#266`) |
| `PW-INSP-20261207-X01-TABLE` | `Yes` | `PREFLIGHT-TABLE-CLAUSES` | `ci.yml` (`PR`-blocking) | Fail if missing Source does not cite `E05 §5.4.6` or blank cell does not cite `E05 §5.4.5` | `Landed` (PR `#280`) |

## 9. Closure Log

| Finding ID | Date Closed | Remediation PR | Independent Closure Evidence (`G03 §5.7.5`, `§5.11.1`) | Confirmed By |
| :--- | :--- | :--- | :--- | :--- |
| `PW-INSP-20261207-F03` | `2026-12-16` | `#269` (`a037c94`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `R01-F03/gutter` `Pass` (`320`/`390`/`639`/`640 px` in-bounds, menu opens) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-O03` | `2026-12-16` | `#268` (`580a7c2`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `4/4 Pass` (`R01-O03/skip`, `S01-skip/document-activate`, `S01-skip/deck-visible`, `S01-skip/deck-activate`) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-S07` | `2026-12-16` | `#270` (`f3f1b87`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `S07-primitives/deck-status-select` `Pass` (`1440×900` `1/1`, `390×844` `5/5` commits) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-X01-SIGNOFF` | `2026-12-16` | `#266` (`eedb665`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2/2 Pass` (`X01-rule/signoff-engine`, `X01-rule/signoff-panel` emit `E05 §5.5.7`) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |
| `PW-INSP-20261207-X01-TABLE` | `2026-12-16` | `#280` (`5c9a992`, `Claude (Code / Web)`) | `PAGEWORKS-PILOT1-RERUN-10` (`Antigravity`, `9152a50`, PR `#311` `fb69c28`): `2/2 Pass` (`X01-rule/table-source-engine` `E05 §5.4.6`, `X01-rule/table-empty-cell-engine` `E05 §5.4.5`) | Hary Irfantri (`owner-pageworks-200-reviewer` / `Approver`) |

## 10. Sign-Off

| Role | Named Party | Principal ID | Decision / Date |
| :--- | :--- | :--- | :--- |
| **Inspector** | `Claude (Code / Web)` (Batches `01–17`) & `Antigravity` (Batches `18–21`, `ADR 0041`) | `claude-pageworks-200-inspector` (frozen scope principal) | Execution completed `2026-12-16` (`562 / 562` rows) |
| **Inspection Reviewer** | Hary Irfantri (Repository Owner, `ADR 0030`) | `owner-pageworks-200-reviewer` | Candidate review & 5 finding closures confirmed `2026-12-16T13:36:13Z` |
| **Approver** | Hary Irfantri (Repository Owner) | `haryirfantri` | Candidate approval & Pilot 1 finalization authorized `2026-12-16T13:36:13Z` |

<!-- inspection-report-facts:{VERSION} -->
```json
{facts_json}
```
<!-- /inspection-report-facts -->
"""
    return md.encode("utf-8")


def main():
    if len(sys.argv) < 2:
        print("Usage: build_finalized.py <materialRoot> [--write-repo]", file=sys.stderr)
        sys.exit(2)
    mat_root = Path(sys.argv[1]).resolve()
    write_repo = "--write-repo" in sys.argv[2:]

    frozen_bytes = git_blob(REPO, RERUN_COMMIT, "docs/audits/framework/pilot1-freeze-package/frozen/ledger-frozen.json")
    frozen = json.loads(frozen_bytes)
    draft_attempts = json.loads((RUN_DIR / "attempts-draft.json").read_text(encoding="utf-8"))
    scope_digest = projection("freeze-v1", freeze_payload(frozen))
    assert scope_digest == frozen["scopeDigest"]

    # Map criteria refs by revision for exact trace.criterionRef resolution
    criteria_by_rev = {}
    for cref in frozen["pins"]["criteriaRefs"]:
        criteria_by_rev.setdefault(cref["revision"], []).append(cref)
    sources = {
        s["id"]: s
        for s in json.loads((FW / "pilot1-freeze-draft" / "catalog.json").read_text(encoding="utf-8"))[
            "criteriaSources"
        ]
    }

    def match_criterion_ref(row):
        crit = row["definition"]["criterion"]
        src = sources.get(crit["source"])
        cands = [r for r in frozen["pins"]["criteriaRefs"] if r["revision"] == crit["ref"]]
        if src and "reference" in src:
            cands = [r for r in cands if r == src["reference"]]
        elif src:
            cands = [r for r in cands if r.get("path") == src.get("path")]
        elif crit["kind"] == "subject-local":
            cands = [r for r in cands if r.get("path") == crit["source"]]
        assert len(cands) == 1, f"Ambiguous criterionRef for {row['id']}: {cands}"
        return cands[0]

    # Material registry (identityDigest -> {ref, data, rcp: {(binding, principal): set(checks)}})
    cats = {}
    extra_blobs = {}  # sha256 -> bytes for newly created artifacts

    def reg(ref, checks, binding=scope_digest, principal=None, data=None):
        k = identity(ref)
        e = cats.setdefault(k, {"ref": ref, "rcp": {}})
        r = e["rcp"].setdefault((binding, principal), set())
        r |= set(checks)
        if data is not None:
            assert sha(data) == ref["sha256"], f"Digest mismatch for {ref}"
            extra_blobs[ref["sha256"]] = data
        return ref

    # 1. Re-register all frozen freeze-payload references (matching pilot1-freeze-package/tools/build.py)
    reg(frozen["schemaRef"], {"provenance"})
    reg(frozen["definitionRef"], {"provenance"})
    reg(frozen["planRef"], {"narrative", "approved-plan", "inventory-reconciliation"})
    reg(frozen["pins"]["subjectRef"], {"provenance", "actual-subject"})
    for r in frozen["pins"]["criteriaRefs"]:
        reg(r, {"provenance", "criterion-status"})
    for r in frozen["policy"]["policyRefs"]:
        reg(r, {"approved-policy"})
    for f in frozen["fixturePins"]:
        reg(f["reference"], {"provenance", "actual-fixture"})
    for i in frozen["inventory"]:
        reg(i["reference"], {"provenance", "subject-inventory"})
    reg(frozen["pins"]["build"]["manifestRef"], {"provenance", "build-parity"})
    for role, e in frozen["roles"].items():
        reg(e["authorityRef"], {"authority", role}, principal=e["principalId"])
        for c in e["capabilityRefs"]:
            reg(c, {"capability"}, principal=e["principalId"])

    # Freeze attestation (exact LF Git blob from pilot1-freeze-package/frozen/freeze-attestation.json)
    freeze_att_bytes = git_blob(REPO, RERUN_COMMIT, "docs/audits/framework/pilot1-freeze-package/frozen/freeze-attestation.json")
    freeze_att_facts = json.loads(freeze_att_bytes)
    reg(
        frozen["approvalRef"],
        {"authority", "independence", "freeze"},
        binding=digest(freeze_att_facts),
        principal=freeze_att_facts["actorId"],
        data=freeze_att_bytes,
    )

    # Frozen ledger baseline snapshot
    frozen_ref = {
        "kind": "artifact",
        "namespace": "standards-pageworks/pilot1",
        "revision": "freeze-r1",
        "objectId": "ledger-frozen.json",
        "sha256": sha(frozen_bytes),
        "label": "Frozen Pilot 1 Ledger baseline",
    }
    reg(frozen_ref, {"snapshot", "history"}, binding=scope_digest, data=frozen_bytes)

    # 2. Build issue-trace artifact snapshots (for Fail rows + finding evidenceRefs)
    issue_refs = {}
    issue_trace_files = {}
    for num, spec in ISSUE_SPECS.items():
        payload = {
            "issueNumber": num,
            "repository": "Irvantri-Standards/standards-pageworks",
            "findingId": spec["findingId"],
            "title": spec["title"],
            "status": "CLOSED",
            "closedAt": spec["closedAt"],
            "fixPr": spec["fixPr"],
            "fixMergeCommit": spec["fixMergeCommit"],
            "fixAuthorPlatform": spec["fixAuthorPlatform"],
            "pilot1FailRows": spec["rows"],
            "independentRerun": {
                "runId": "PAGEWORKS-PILOT1-RERUN-10",
                "issue": 310,
                "pr": 311,
                "mergeCommit": RERUN_COMMIT,
                "executingPlatform": "Antigravity",
                "summary": spec["rerunSummary"],
            },
        }
        b = (json.dumps(payload, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
        obj_id = f"issue-{num}.json"
        ref = {
            "kind": "artifact",
            "namespace": "standards-pageworks/pilot1-issues",
            "revision": "pilot1-final-r1",
            "objectId": obj_id,
            "sha256": sha(b),
            "label": f"Issue #{num} remediation and closure trace",
        }
        reg(ref, {"finding-trace", "access", "retention"}, binding=scope_digest, data=b)
        issue_refs[num] = ref
        issue_trace_files[obj_id] = b

    # Independent rerun results evidence ref (committed in Git at RERUN_COMMIT)
    rerun_results_bytes = git_blob(REPO, RERUN_COMMIT, "docs/audits/framework/pilot1-rerun-10/rerun-10-results.json")
    rerun_results_ref = {
        "kind": "artifact",
        "namespace": "standards-pageworks/pilot1-rerun-10",
        "revision": "rerun-10-r1",
        "objectId": "rerun-10-results.json",
        "sha256": sha(rerun_results_bytes),
        "label": "PAGEWORKS-PILOT1-RERUN-10 evaluated results (10/10 Pass on 9152a50)",
    }
    reg(rerun_results_ref, {"finding-trace", "access", "retention"}, binding=scope_digest, data=rerun_results_bytes)

    # 3. Assemble finalized Ledger rows (562 rows: 551 Pass, 10 Fail, 1 Blocked)
    run = copy.deepcopy(frozen)
    run["state"] = "finalized"
    run["revision"] = frozen["revision"]  # revision 1 for initial finalization; revision > 1 requires correctionOf
    run["frozenRef"] = frozen_ref

    fixtures_by_id = {f["id"]: f for f in run["fixturePins"]}
    ev_by_batch = {}
    for b, items in draft_attempts["evidenceFiles"].items():
        ev_by_batch[b] = []
        for it in items:
            rf = it["repoFile"]
            data = evidence_bytes(rf)
            ref = {
                "kind": "artifact",
                "namespace": "standards-pageworks/pilot1-evidence",
                "revision": "pilot1-r1",
                "objectId": rf,
                "sha256": sha(data),
                "label": f"Pilot 1 batch {b} synthetic evidence ({rf})",
            }
            ev_by_batch[b].append((make_evidence_id(b, rf), ref, data))

    # Map rowId (without :a) -> batch number
    row_to_batch = {}
    for f in sorted(RUN_DIR.glob("batch-*-results.json")):
        b = f.name.split("-")[1]
        res = json.loads(f.read_text(encoding="utf-8"))
        for rid in res["rows"]:
            row_to_batch[rid] = b

    for row in run["rows"]:
        short_id = row["id"][:-2]  # strip :a
        draft = draft_attempts["attempts"][short_id]
        outcome = draft["outcome"]
        att_id = make_attempt_id(row["id"])
        rec_at = draft["recordedAtCandidate"] or DECIDED_AT
        # Ensure recordedAt has Z or offset
        if rec_at.endswith("+00:00"):
            rec_at = rec_at[:-6] + "Z"

        if outcome == "Blocked":
            attempt = {
                "id": att_id,
                "kind": "prerequisite",
                "recordedAt": rec_at,
                "outcome": "Blocked",
                "blocker": {
                    "ownerId": "haryirfantri",
                    "prerequisite": (
                        "Frozen subject 5370befa was a docs/audit-only commit outside live-smoke.yml push paths, "
                        "so no deployed live-smoke workflow run exists for 5370befa (ADR 0041 Decision 3 accepts "
                        "CI verify run 48742284034 plus local dist/build-info.json without re-freezing)."
                    ),
                    "retryCondition": (
                        "Re-run C04-provenance on a production-path main commit that triggers live-smoke.yml."
                    ),
                },
            }
            row["disposition"] = "Blocked"
            row["currentAttemptId"] = att_id
            row["attempts"] = [attempt]
            continue

        batch = row_to_batch[short_id]
        req_fids = row["fixtureVariant"]["fixtureIds"]
        crit_ref = match_criterion_ref(row)

        ev_list = []
        for ev_id, ev_ref, ev_data in ev_by_batch[batch]:
            ev_obj = {
                "id": ev_id,
                "reference": ev_ref,
                "classification": "restricted",
                "sanitization": SANITIZATION_NOTE,
                "retention": RETENTION_NOTE,
                "trace": {
                    "rowId": row["id"],
                    "attemptId": att_id,
                    "criterionRef": crit_ref,
                    "fixtureIds": req_fids,
                },
            }
            ev_list.append(ev_obj)
            reg(
                ev_ref,
                {"integrity", "access", "retention", "sanitization", "relevance", "actual-execution"},
                binding=digest([row["id"], att_id, ev_obj]),
                data=ev_data,
            )

        finding_ids = list(draft["result"].get("findingIds", []))
        row_issue_refs = []
        for fid in finding_ids:
            inum = FINDING_TO_ISSUE[fid]
            if issue_refs[inum] not in row_issue_refs:
                row_issue_refs.append(issue_refs[inum])

        needs_build = (
            any(o["effective"] for o in row["overrides"] if o["field"] == "requiresBuild")
            or (
                row["definition"]["requiresBuild"]
                and not any(o["field"] == "requiresBuild" for o in row["overrides"])
            )
            or row["definition"]["contextKind"] == "ui"
        )
        execution = {
            "subjectRef": run["pins"]["subjectRef"],
            "executorId": run["roles"]["inspector"]["principalId"],
            "fixturePins": [fixtures_by_id[fid] for fid in req_fids],
            "timestamp": rec_at,
            "tool": strip_urls(draft["execution"]["tool"]),
            "toolVersion": strip_urls(draft["execution"]["toolVersion"]),
        }
        if needs_build:
            execution["build"] = run["pins"]["build"]

        attempt = {
            "id": att_id,
            "kind": "execution",
            "recordedAt": rec_at,
            "outcome": outcome,
            "execution": execution,
            "result": {
                "expected": row["definition"]["criterion"]["expectation"],
                "actual": strip_urls(draft["result"]["actual"]),
                "measurement": strip_urls(draft["result"]["measurement"]),
                "grade": "Measured",
                "reproduction": strip_urls(draft["result"]["reproduction"]),
                "evidence": ev_list,
                "findingIds": finding_ids,
                "issueRefs": row_issue_refs,
            },
        }
        row["disposition"] = outcome
        row["currentAttemptId"] = att_id
        row["attempts"] = [attempt]

    # 4. Build finalization block & resultContentDigest (assurance = Insufficient per semantics.py)
    assurance_rationale = (
        "All 562 frozen rows executed (551 Pass, 10 Fail, 1 Blocked, 0 Pending). "
        "All 5 findings covering the 10 Fail rows against 5370befa were remediated on main (#266, #268, #269, #270, #280) "
        "and independently verified 10/10 Pass in PAGEWORKS-PILOT1-RERUN-10 (Antigravity, 9152a50, PR #311 fb69c28) "
        "with Repository Owner closure confirmation under G03 §5.7.5. "
        "The 0.2.0-pilot ledger records assurance=Insufficient solely because mandatory high-criticality row C04-provenance:a "
        "is Blocked on docs-only commit 5370befa (no live-smoke run exists); Repository Owner accepted CI verify run 48742284034 "
        "plus local dist/build-info.json as an ADR 0026 evidence-gap disposition in ADR 0041 Decision 3 without re-freezing."
    )
    run["finalization"] = {
        "assurance": "Insufficient",
        "rationale": assurance_rationale,
        "qualifiedGapRowIds": [],
        "qualifiedGaps": [],
        "decidedAt": DECIDED_AT,
    }
    run["resultContentDigest"] = result_digest(run)

    # 5. Build the 5 v2Finding objects + Owner finding-closure attestations (G03 §5.7.5)
    attestation_files = {}

    def make_attest(obj_id: str, decision: str, target_type: str, target_digest: str, covered: list, role: str, statement: str, ev_refs=None):
        facts = {
            "factsVersion": VERSION,
            "decision": decision,
            "runId": run["runId"],
            "scopeRevision": run["scopeRevision"],
            "revision": run["revision"],
            "actorId": run["roles"][role]["principalId"],
            "role": role,
            "decidedAt": DECIDED_AT,
            "subjectRef": run["pins"]["subjectRef"],
            "planRef": run["planRef"],
            "schemaRef": run["schemaRef"],
            "definitionRef": run["definitionRef"],
            "scopeDigest": scope_digest,
            "targetType": target_type,
            "targetDigest": target_digest,
            "coveredIds": list(covered),
            "evidenceRefs": list(ev_refs or []),
            "statement": statement,
        }
        b = (json.dumps(facts, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
        ref = {
            "kind": "attestation",
            "namespace": "standards-pageworks/pilot1",
            "revision": "pilot1-final-r1",
            "objectId": obj_id,
            "sha256": sha(b),
            "label": f"Owner {decision} attestation ({obj_id})",
        }
        reg(
            ref,
            {"authority", "independence", decision},
            binding=digest(facts),
            principal=facts["actorId"],
            data=b,
        )
        for evr in (ev_refs or []):
            reg(evr, {"decision-evidence"}, binding=digest(facts))
        attestation_files[obj_id] = b
        return ref

    findings_list = []
    for num in (229, 230, 248, 255, 275):
        spec = ISSUE_SPECS[num]
        fid = spec["findingId"]
        finding_no_dec = {
            "id": fid,
            "rowIds": spec["rows"],
            "severity": spec["severity"],
            "priority": spec["priority"],
            "status": "Closed",
            "newShallBreach": False,
            "awaitingProtectedAuthorization": False,
            "dueDate": spec["dueDate"],
            "evidenceRefs": [issue_refs[num], rerun_results_ref],
            "kind": "Non-Conformity",
        }
        d_digest = decision_digest(run, "finding-closure", [fid], finding_no_dec, run["revision"])
        short_tag = fid.replace("PW-INSP-20261207-", "")
        closure_ref = make_attest(
            f"closure-{short_tag}.json",
            "finding-closure",
            "decision-v1",
            d_digest,
            [fid],
            "reviewer",
            (
                f"Repository Owner (Inspection Reviewer / Approver) confirms closure of {fid} (issue #{num}, "
                f"remediated by Claude (Code / Web) in PR #{spec['fixPr']} {spec['fixMergeCommit'][:7]}) "
                f"based on independent Antigravity measurement in PAGEWORKS-PILOT1-RERUN-10 (PR #311 {RERUN_COMMIT[:7]}) "
                f"under G03 §5.7.5 and §5.11.1. Owner session order: 2026-12-16 21:36:13+08:00."
            ),
            ev_refs=[issue_refs[num], rerun_results_ref],
        )
        finding_full = dict(finding_no_dec, decisionRefs=[closure_ref])
        findings_list.append(finding_full)

    # 6. Build v2ReportFacts and TPL-G03-01 Markdown report
    report_facts = {
        "factsVersion": VERSION,
        "runId": run["runId"],
        "scopeRevision": run["scopeRevision"],
        "revision": run["revision"],
        "scopeDigest": scope_digest,
        "resultContentDigest": run["resultContentDigest"],
        "assessmentTime": frozen["policy"]["assessmentTime"],
        "assurance": run["finalization"]["assurance"],
        "assuranceRationale": run["finalization"]["rationale"],
        "qualifiedGapRowIds": [],
        "qualifiedGaps": [],
        "releaseRecommendation": "Proceed",
        "findings": findings_list,
        "limitations": [
            "Targeted tranche of 562 applicable rows out of 3,022 applicable baseline rows (PR #198); remaining 2,460 rows remain outside this tranche.",
            "C04-provenance:a is Blocked on docs-only frozen subject 5370befa (no live-smoke run exists); Owner ADR 0026 gap acceptance recorded in ADR 0041 Decision 3.",
            "Batches 18-21 (280 rows) and PAGEWORKS-PILOT1-RERUN-10 (10 rows) were executed by Antigravity on Windows x64 with Chrome 159.0.8154.58 (disclosed per ADR 0026 E5 and ADR 0041); Batches 01-17 (282 rows) were executed by Claude (Code / Web) on Linux x86_64 with Chromium 156.0.8078.79.",
            "Single Chromium/Chrome browser engine family; live screen-reader assistive-technology spot checks remain separate per H01 §5.8.1.",
        ],
    }
    report_bytes = build_report_markdown(report_facts)
    report_ref = {
        "kind": "artifact",
        "namespace": "standards-pageworks/pilot1",
        "revision": "pilot1-final-r1",
        "objectId": "2026-12-16-pilot1-targeted-inspection-report.md",
        "sha256": sha(report_bytes),
        "label": "Pilot 1 TPL-G03-01 Targeted Inspection Report",
    }
    run["reportRef"] = report_ref
    run["candidateDigest"] = candidate_digest(run)

    reg(
        report_ref,
        {"narrative", "ten-sections", "finding-trace"},
        binding=run["candidateDigest"],
        data=report_bytes,
    )

    # 7. Candidate-review and candidate-approval attestations
    approved_ids = [run["runId"]]
    run["finalization"]["reviewerRef"] = make_attest(
        "candidate-review.json",
        "candidate-review",
        "candidate-v1",
        run["candidateDigest"],
        approved_ids,
        "reviewer",
        (
            "Repository Owner (Inspection Reviewer under ADR 0030) completes candidate review of finalized "
            "PAGEWORKS-PILOT1-200 (562/562 executed: 551 Pass, 10 Fail closed via PAGEWORKS-PILOT1-RERUN-10, "
            "1 Blocked C04-provenance with ADR 0041 Decision 3 gap acceptance; 48 private Drive evidence files "
            "verified 9/9 for Batches 18-21 and 39/39 for Batches 01-17). Owner session order: 2026-12-16 21:36:13+08:00."
        ),
    )
    run["finalization"]["approverRef"] = make_attest(
        "candidate-approval.json",
        "candidate-approval",
        "candidate-v1",
        run["candidateDigest"],
        approved_ids,
        "approver",
        (
            "Repository Owner (Approver) approves single-pass finalization of PAGEWORKS-PILOT1-200, adopting "
            "restricted evidence classification, #172 90-day retention trial (through 2027-03-11), ADR 0041 "
            "Antigravity execution and C04-provenance gap acceptance, and G03 §5.7.5 closure of all 5 findings "
            "(Release Recommendation: Proceed). Owner session order: 2026-12-16 21:36:13+08:00."
        ),
    )
    run["finalization"]["ledgerDigest"] = ledger_digest(run)

    # 8. Build material root (loose git objects + .bin materials) & resolver.json & trust.json
    repos = {
        "github.com/Irvantri-Standards/standards-pageworks": REPO,
        "github.com/Irvantri-Standards/standards-design": SD_REPO,
    }
    # Index existing docs artifacts by sha256 (LF-normalized via git blob AND disk)
    disk_idx = {}
    for base, _, fs in os.walk(REPO / "docs"):
        for fname in fs:
            p = Path(base) / fname
            try:
                raw_b = p.read_bytes()
                disk_idx.setdefault(sha(raw_b), raw_b)
                lf_b = raw_b.replace(b"\r\n", b"\n")
                disk_idx.setdefault(sha(lf_b), lf_b)
            except OSError:
                pass
    disk_idx.update(extra_blobs)

    def resolve_blob(ref):
        k = ref["kind"]
        if k == "git-file":
            return git_blob(repos[ref["namespace"]], ref["commit"], ref["path"])
        if k == "git-commit":
            return git_commit_obj(repos[ref["namespace"]], ref["commit"])
        data = disk_idx.get(ref["sha256"])
        assert data is not None, f"Missing material bytes for {ref}"
        return data

    def rmtree_ro(p: Path):
        if not p.exists():
            return
        def _onexc(func, path, _exc):
            try:
                os.chmod(path, 0o700)
            except OSError:
                pass
            func(path)
        shutil.rmtree(p, onexc=_onexc)

    reuse_git = "--reuse-git" in sys.argv[2:]
    if reuse_git and (mat_root / "g").is_dir():
        rmtree_ro(mat_root / "m")
    else:
        rmtree_ro(mat_root)
    (mat_root / "m").mkdir(parents=True, exist_ok=True)

    entries = []
    receipts = []
    for n, (k, e) in enumerate(sorted(cats.items()), start=1):
        ref = e["ref"]
        data = resolve_blob(ref)
        if "sha256" in ref:
            assert sha(data) == ref["sha256"], f"Digest mismatch resolving {ref}"
        rel = f"m/{n}.bin"
        (mat_root / rel).write_bytes(data)
        proofs = []
        for (binding, principal), checks in sorted(
            e["rcp"].items(), key=lambda x: (x[0][0], x[0][1] or "")
        ):
            rid = f"r{len(receipts) + 1}"
            receipts.append(
                {
                    "id": rid,
                    "verifier": "owner-bootstrap-process",
                    "principal": principal or "owner-pageworks-200-reviewer",
                    "time": DECIDED_AT,
                    "identityDigest": k,
                    "byteDigest": sha(data),
                    "checks": sorted(checks | {"immutable"}),
                    "binding": binding,
                }
            )
            proofs.append(rid)
        entries.append({"identity": ref, "relativePath": rel, "proofRefs": proofs})

    # Export loose Git objects for all git-* references in the finalized ledger
    need_commits = {}
    for ref in references(run):
        if ref["kind"].startswith("git-"):
            need_commits.setdefault(ref["namespace"], set()).add(ref["commit"])
    gobj = {}
    for ns, commits in sorted(need_commits.items()):
        rel_g = "g/" + ns.split("/")[-1]
        if not (reuse_git and (mat_root / rel_g).is_dir()):
            (mat_root / rel_g).mkdir(parents=True, exist_ok=True)
            objs = subprocess.check_output(
                ["git", "-C", str(repos[ns]), "rev-list", "--objects"] + sorted(commits)
            )
            pack = subprocess.run(
                ["git", "-C", str(repos[ns]), "pack-objects", "--stdout"],
                input=objs,
                capture_output=True,
                check=True,
            ).stdout
            tmp_bare = mat_root / "_tmp_bare"
            rmtree_ro(tmp_bare)
            subprocess.run(["git", "init", "-q", "--bare", str(tmp_bare)], check=True)
            subprocess.run(
                ["git", "-C", str(tmp_bare), "unpack-objects", "-q"],
                input=pack,
                check=True,
            )
            shutil.copytree(
                tmp_bare / "objects",
                mat_root / rel_g,
                dirs_exist_ok=True,
                ignore=shutil.ignore_patterns("pack", "info"),
            )
            rmtree_ro(tmp_bare)
        gobj[ns] = rel_g

    resolver_bytes = (
        json.dumps({"entries": entries, "gitObjects": gobj}, indent=2, ensure_ascii=False) + "\n"
    ).encode("utf-8")
    trust_obj = {
        "process": "owner-bootstrap-process",
        "verifiers": [
            {
                "id": "owner-bootstrap-process",
                "method": (
                    "Repository Owner written process assertions (2026-12-12 freeze under ADR 0030; "
                    "2026-12-16 single-pass finalization under ADR 0041 and #200)"
                ),
                "from": "2026-12-11T00:00:00+00:00",
                "until": "2027-12-31T00:00:00+00:00",
            }
        ],
        "receipts": receipts,
        "history": [
            {
                "runId": run["runId"],
                "scopeRevision": run["scopeRevision"],
                "workingHead": frozen_ref,
                "finalizedHead": None,
            }
        ],
    }
    trust_bytes = (json.dumps(trust_obj, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    ledger_bytes = (json.dumps(run, indent=2, ensure_ascii=False) + "\n").encode("utf-8")

    # Always write resolver/trust/ledger into material root for immediate validation
    (mat_root / "resolver.json").write_bytes(resolver_bytes)
    (mat_root / "trust.json").write_bytes(trust_bytes)
    (mat_root / "ledger-finalized.json").write_bytes(ledger_bytes)

    if write_repo:
        (FINAL_DIR / "issue-traces").mkdir(parents=True, exist_ok=True)
        (FINAL_DIR / "attestations").mkdir(parents=True, exist_ok=True)
        for obj_id, b in issue_trace_files.items():
            (FINAL_DIR / "issue-traces" / obj_id).write_bytes(b)
        for obj_id, b in attestation_files.items():
            (FINAL_DIR / "attestations" / obj_id).write_bytes(b)
        REPORT_PATH.write_bytes(report_bytes)
        (FINAL_DIR / "ledger-finalized.json").write_bytes(ledger_bytes)
        (FINAL_DIR / "resolver.json").write_bytes(resolver_bytes)
        (FINAL_DIR / "trust.json").write_bytes(trust_bytes)

    summary = {
        "scopeDigest": scope_digest,
        "resultContentDigest": run["resultContentDigest"],
        "candidateDigest": run["candidateDigest"],
        "ledgerDigest": run["finalization"]["ledgerDigest"],
        "reportSha256": sha(report_bytes),
        "trustSha256": sha(trust_bytes),
        "resolverEntries": len(entries),
        "receipts": len(receipts),
        "wroteRepo": write_repo,
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
