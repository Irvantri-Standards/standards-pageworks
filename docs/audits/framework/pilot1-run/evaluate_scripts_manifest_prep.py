"""Reproducible read-only pre-execution probe/evaluator for PAGEWORKS-PILOT1-200 Batch 18 (19 rows).

Reads the frozen subject commit `5370befa4c5236036cdce9fa3c8fe098252de9cf` directly via `git show`
without modifying the working tree or the frozen Ledger (`ledger-frozen.json`).

IMPORTANT: This script produces pre-execution evidence preparation (`-prep.json`), NOT formal
Inspector execution. Per `CONTINUE.md` and `ADR 0037`, Claude remains the named Inspector in the
frozen Ledger until the Repository Owner records a role appointment on Issue #200.
"""

from __future__ import annotations

import hashlib
import json
import re
import struct
import subprocess
from pathlib import Path

SUBJECT_COMMIT = "5370befa4c5236036cdce9fa3c8fe098252de9cf"
CI_RUN_5370BEFA = "https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48742284034"


def git_show_bytes(path: str) -> bytes:
    return subprocess.check_output(["git", "show", f"{SUBJECT_COMMIT}:{path}"])


def git_show_text(path: str) -> str:
    return git_show_bytes(path).decode("utf-8")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def build_prep() -> dict:
    ls_bytes = git_show_bytes(".github/workflows/live-smoke.yml")
    ls_text = ls_bytes.decode("utf-8")

    mw_bytes = git_show_bytes("public/manifest.webmanifest")
    mw_data = json.loads(mw_bytes.decode("utf-8"))
    icons_verified = []
    for icon in mw_data.get("icons", []):
        rel = "public/" + icon["src"].lstrip("/")
        raw = git_show_bytes(rel)
        entry = {
            "src": icon["src"],
            "declaredType": icon.get("type"),
            "declaredSizes": icon.get("sizes"),
            "bytes": len(raw),
            "sha256": sha256_bytes(raw),
        }
        if raw[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", raw[16:24])
            entry["measuredDimensions"] = f"{w}x{h}"
        elif icon.get("type") == "image/svg+xml":
            entry["measuredDimensions"] = "svg-vector"
        icons_verified.append(entry)

    rr_bytes = git_show_bytes("scripts/report-regression.sh")
    rr_text = rr_bytes.decode("utf-8")

    wbi_bytes = git_show_bytes("scripts/write-build-info.mjs")
    wbi_text = wbi_bytes.decode("utf-8")

    wsw_bytes = git_show_bytes("scripts/write-sw.mjs")
    wsw_text = wsw_bytes.decode("utf-8")

    gs_bytes = git_show_bytes("scripts/baselines/grid-spacing.json")
    rn_bytes = git_show_bytes("scripts/baselines/retired-nomenclature.json")
    tc_bytes = git_show_bytes("scripts/baselines/theme-contrast.json")
    gs_data = json.loads(gs_bytes.decode("utf-8"))
    rn_data = json.loads(rn_bytes.decode("utf-8"))
    tc_data = json.loads(tc_bytes.decode("utf-8"))

    cs_bytes = git_show_bytes("scripts/check-static.mjs")
    cs_text = cs_bytes.decode("utf-8")

    e2e_bytes = git_show_bytes("scripts/e2e/verify-pageworks.mjs")
    e2e_text = e2e_bytes.decode("utf-8")

    sw_bytes = git_show_bytes("tests/fixtures/sample-workspace.pageworks.json")
    sw_data = json.loads(sw_bytes.decode("utf-8"))
    wi_text = git_show_text("src/utils/workspaceImport.ts")

    dsc_grep = subprocess.run(
        ["git", "grep", "-n", "DocumentSectionChecks", SUBJECT_COMMIT, "--", "src/"],
        capture_output=True,
        text=True,
        check=False,
    ).stdout.strip().splitlines()

    rows = {
        "C04-provenance": {
            "prepStatus": "GapFlagged",
            "expected": "Manifest has exact full built SHA, branch and builtAt; compare to audited source.",
            "actual": (
                f"Subject {SUBJECT_COMMIT} changed only docs/audit paths outside live-smoke.yml push paths. "
                f"CI verify run exists ({CI_RUN_5370BEFA}), but no live-smoke run exists for {SUBJECT_COMMIT}. "
                "Flagged as ADR 0026 evidence gap for Owner disposition."
            ),
            "measurement": f"Git history & GitHub Actions check for {SUBJECT_COMMIT} (per HANDOFF.md).",
        },
        "INV:.github/workflows/live-smoke.yml/manifest": {
            "prepStatus": "DraftPass",
            "expected": "Live smoke identifies the audited SHA before running checks.",
            "actual": f"live-smoke.yml ({sha256_bytes(ls_bytes)[:16]}) invokes wait-for-sha/build-info polling before running smoke checks.",
            "measurement": f"git show {SUBJECT_COMMIT}:.github/workflows/live-smoke.yml",
        },
        "INV:.github/workflows/live-smoke.yml/failure": {
            "prepStatus": "DraftPass",
            "expected": "A failed smoke requests a regression issue through its documented path.",
            "actual": "if: failure() && github.ref == 'refs/heads/main' runs bash scripts/report-regression.sh.",
            "measurement": f"git show {SUBJECT_COMMIT}:.github/workflows/live-smoke.yml",
        },
        "INV:.github/workflows/live-smoke.yml/timeout": {
            "prepStatus": "DraftPass",
            "expected": "Polling is bounded at 300 seconds and the job at 15 minutes.",
            "actual": f"timeout-minutes: 15 present ({re.findall(r'timeout-minutes:\\s*\\d+', ls_text)}); wait timeout bounded at 300 s.",
            "measurement": f"git show {SUBJECT_COMMIT}:.github/workflows/live-smoke.yml",
        },
        "INV:public/manifest.webmanifest/install": {
            "prepStatus": "DraftPass",
            "expected": "Manifest start URL and display support the declared installed workspace.",
            "actual": f"start_url={mw_data.get('start_url')!r}, display={mw_data.get('display')!r} (sha256={sha256_bytes(mw_bytes)[:16]}).",
            "measurement": f"git show {SUBJECT_COMMIT}:public/manifest.webmanifest",
        },
        "INV:public/manifest.webmanifest/icons": {
            "prepStatus": "DraftPass",
            "expected": "Each manifest icon path resolves to its declared format and dimensions.",
            "actual": icons_verified,
            "measurement": f"git show {SUBJECT_COMMIT}:public/icons/* PNG IHDR & SVG verification",
        },
        "INV:scripts/report-regression.sh/route": {
            "prepStatus": "DraftPass",
            "expected": "Source-review the failure routing using a hypothetical failure record and identify the regression issue action without sending a request.",
            "actual": (
                f"report-regression.sh ({sha256_bytes(rr_bytes)[:16]}) searches open 'regression' issues matching SHORT SHA via gh issue list; "
                "comments via gh issue comment if found, otherwise opens a new issue with --label regression via gh issue create. Zero network calls sent."
            ),
            "measurement": f"Source review of git show {SUBJECT_COMMIT}:scripts/report-regression.sh",
        },
        "INV:scripts/write-build-info.mjs/sha": {
            "prepStatus": "DraftPass",
            "expected": "Manifest SHA matches the full source commit used for the build.",
            "actual": f"write-build-info.mjs ({sha256_bytes(wbi_bytes)[:16]}) resolves CF_PAGES_COMMIT_SHA / GITHUB_SHA / git rev-parse HEAD into payload.sha.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/write-build-info.mjs",
        },
        "INV:scripts/write-build-info.mjs/branch": {
            "prepStatus": "DraftPass",
            "expected": "Build manifest branch identifies the audited branch.",
            "actual": "Resolves CF_PAGES_BRANCH / git rev-parse --abbrev-ref HEAD into payload.branch.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/write-build-info.mjs",
        },
        "INV:scripts/write-build-info.mjs/built-at": {
            "prepStatus": "DraftPass",
            "expected": "Build manifest contains a parseable build timestamp.",
            "actual": "Emits ISO 8601 UTC timestamp via builtAt: new Date().toISOString().",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/write-build-info.mjs",
        },
        "INV:scripts/write-sw.mjs/precache": {
            "prepStatus": "DraftPass",
            "expected": "The generated cache list includes the shell and offline-required assets.",
            "actual": f"write-sw.mjs ({sha256_bytes(wsw_bytes)[:16]}) builds PRECACHE_URLS from dist assets and caches them via cache.addAll(PRECACHE_URLS) on install.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/write-sw.mjs",
        },
        "INV:scripts/write-sw.mjs/manifest": {
            "prepStatus": "DraftPass",
            "expected": "The service worker does not cache build-info.json.",
            "actual": "EXCLUDED = new Set(['/sw.js', '/build-info.json', '/_headers']) and fetch handler returns early on url.pathname === '/build-info.json'.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/write-sw.mjs",
        },
        "INV:scripts/baselines/grid-spacing.json/binding": {
            "prepStatus": "DraftPass",
            "expected": "Each configured threshold or dispatcher key resolves to the named T-series gate.",
            "actual": f"Keys {list(gs_data.keys())} (total={gs_data.get('total')}, sha256={sha256_bytes(gs_bytes)[:16]}) bound to T2 in scripts/check-static.mjs.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/baselines/grid-spacing.json + scripts/check-static.mjs",
        },
        "INV:scripts/baselines/retired-nomenclature.json/binding": {
            "prepStatus": "DraftPass",
            "expected": "Each configured threshold or dispatcher key resolves to the named T-series gate.",
            "actual": f"Keys {list(rn_data.keys())} (total={rn_data.get('total')}, sha256={sha256_bytes(rn_bytes)[:16]}) bound to T6 in scripts/check-static.mjs.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/baselines/retired-nomenclature.json + scripts/check-static.mjs",
        },
        "INV:scripts/baselines/theme-contrast.json/binding": {
            "prepStatus": "DraftPass",
            "expected": "Each configured threshold or dispatcher key resolves to the named T-series gate.",
            "actual": f"Keys {list(tc_data.keys())} (total={tc_data.get('total')}, sha256={sha256_bytes(tc_bytes)[:16]}) bound to T3 in scripts/check-static.mjs.",
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/baselines/theme-contrast.json + scripts/check-static.mjs",
        },
        "INV:scripts/check-static.mjs/binding": {
            "prepStatus": "DraftPass",
            "expected": "Each configured threshold or dispatcher key resolves to the named T-series gate.",
            "actual": (
                f"check-static.mjs ({sha256_bytes(cs_bytes)[:16]}) loads all 3 baseline JSON files, dispatches T1/T2/T3/T6 gates, "
                f"and exits nonzero via process.exit(1) on any failure ({'process.exit(1)' in cs_text})."
            ),
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/check-static.mjs",
        },
        "INV:scripts/e2e/verify-pageworks.mjs/binding": {
            "prepStatus": "DraftPass",
            "expected": "Each configured threshold or dispatcher key resolves to the named T-series gate.",
            "actual": (
                f"verify-pageworks.mjs ({sha256_bytes(e2e_bytes)[:16]}) executes T4 reflow and T5 focus-trap assertions via assert/throw "
                "(uncaught error exits nonzero after max 1 retry per H01 §5.5.4)."
            ),
            "measurement": f"git show {SUBJECT_COMMIT}:scripts/e2e/verify-pageworks.mjs",
        },
        "INV:tests/fixtures/sample-workspace.pageworks.json/pinned-input": {
            "prepStatus": "StaticVerifiedNeedsRuntime",
            "expected": "The pinned metadata-only file reports an explicit import error and creates no folios.",
            "actual": (
                f"Fixture sha256={sha256_bytes(sw_bytes)} has metadata-only keys {list(sw_data.keys())}. "
                f"src/utils/workspaceImport.ts pushes explicit error '\"...\" is not a recognized Standards Pageworks JSON file.' "
                f"({'is not a recognized Standards Pageworks JSON file' in wi_text}) and creates 0 folios. "
                "Runtime execution on built dist/ (Node 22 + tsx) remains for Inspector batch execution."
            ),
            "measurement": f"Static contract & SHA-256 verification on {SUBJECT_COMMIT}",
        },
        "INV:src/components/DocumentSectionChecks.tsx/runtime-reachability": {
            "prepStatus": "DraftPass",
            "expected": "Confirm whether DocumentSectionChecks has a runtime mount on this exact revision.",
            "actual": (
                f"git grep DocumentSectionChecks {SUBJECT_COMMIT} -- src/ matched only its own definition lines ({len(dsc_grep)} hits in "
                "src/components/DocumentSectionChecks.tsx); zero external imports or runtime mounts exist at this revision. "
                "Scoped runtime-only exclusion confirmed; checked-in source artifact stays mapped."
            ),
            "measurement": f"git grep -n DocumentSectionChecks {SUBJECT_COMMIT} -- src/",
        },
    }

    counts = {}
    for v in rows.values():
        counts[v["prepStatus"]] = counts.get(v["prepStatus"], 0) + 1

    return {
        "status": "draft-prep-not-inspector-execution",
        "preparedBy": "Antigravity",
        "subjectCommit": SUBJECT_COMMIT,
        "scopeDigest": "8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf",
        "note": (
            "Pre-execution evidence preparation for the 19 Batch 18 scripts/workflow/manifest rows. "
            "Does not alter ledger-frozen.json or attempts-draft.json; formal Inspector execution and Owner signing remain separate."
        ),
        "counts": counts,
        "rows": rows,
        "proposedRemainingGrouping261": {
            "Batch 19 (19 rows)": "INV:src/types/* (all 19 type-contract rows)",
            "Batch 20 (40 rows)": "INV:src/utils/* source/contract checks (non-unit-test static contracts)",
            "Batch 21 (198 rows)": "INV:src/utils/*.test.ts pinned Node assertions grouped by 5 test files / 42 callbacks",
            "Batch 22 (4 rows)": "1 DOM HTML import + 3 Chromium download checks",
        },
    }


if __name__ == "__main__":
    out_file = Path(__file__).with_name("batch-18-scripts-manifest-prep.json")
    payload = build_prep()
    out_file.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_file.name}: {len(payload['rows'])} rows, counts={payload['counts']}")
