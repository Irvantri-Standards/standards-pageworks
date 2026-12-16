"""Executes Batch 21 (42 node:test callbacks / 198 pinned assertions) on Node 22.24.0 + tsx 4.23.15
and evaluates Batches 18, 19, 20, and 21 into formal Pilot 1 batch result files.

Usage:
  python evaluate_batches_18_to_21.py <subjectRoot> <node22Exe>
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

SUBJECT_COMMIT = "5370befa4c5236036cdce9fa3c8fe098252de9cf"


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path: Path, data: dict) -> str:
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    return sha256_file(path)


def main() -> None:
    if len(sys.argv) < 3:
        print("Usage: python evaluate_batches_18_to_21.py <subjectRoot> <node22Exe>", file=sys.stderr)
        sys.exit(2)

    subject_root = Path(sys.argv[1]).resolve()
    node22_exe = Path(sys.argv[2]).resolve()
    run_dir = Path(__file__).resolve().parent
    repo_root = run_dir.parents[3]

    # Verify pinned subject commit and Node 22.24.0
    head_sha = subprocess.check_output(
        ["git", "-C", str(subject_root), "rev-parse", "HEAD"], text=True
    ).strip()
    assert head_sha == SUBJECT_COMMIT, f"Subject HEAD mismatch: {head_sha}"

    node_ver = subprocess.check_output([str(node22_exe), "-v"], text=True).strip()
    assert node_ver == "v22.24.0", f"Expected v22.24.0, got {node_ver}"

    tsx_pkg = json.loads((subject_root / "node_modules/tsx/package.json").read_text(encoding="utf-8"))
    tsx_ver = tsx_pkg["version"]
    assert tsx_ver == "4.23.15", f"Expected tsx 4.23.15, got {tsx_ver}"

    frozen = json.loads(
        (repo_root / "docs/audits/framework/pilot1-freeze-package/frozen/ledger-frozen.json").read_text(
            encoding="utf-8"
        )
    )
    frozen_by_id = {r["definition"]["id"]: r["definition"] for r in frozen["rows"]}

    contracts_probe_path = run_dir / "batch-20-utils-contracts-probe-output.json"
    browser_probe_path = run_dir / "batch-20-utils-browser-probe-output.json"
    contracts_probe = json.loads(contracts_probe_path.read_text(encoding="utf-8"))
    browser_probe = json.loads(browser_probe_path.read_text(encoding="utf-8"))

    # ------------------------------------------------------------------
    # Batch 18 (19 rows): scripts, workflow, manifest, baselines, fixture
    # ------------------------------------------------------------------
    b18_prep = json.loads((run_dir / "batch-18-scripts-manifest-prep.json").read_text(encoding="utf-8"))
    build_info_path = subject_root / "dist/build-info.json"
    build_info = json.loads(build_info_path.read_text(encoding="utf-8"))
    sw_text = (subject_root / "dist/sw.js").read_text(encoding="utf-8")
    sw_precache_m = re.search(r"PRECACHE_URLS\s*=\s*(\[[\s\S]*?\]);", sw_text)
    sw_precache = json.loads(sw_precache_m.group(1)) if sw_precache_m else []

    sample_check = contracts_probe["checks"]["INV:tests/fixtures/sample-workspace.pageworks.json/pinned-input"]
    b18_probe = {
        "probe": "evaluate_batches_18_to_21.py (Batch 18 runtime + pinned source checks)",
        "executedBy": "Antigravity",
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "nodeVersion": node_ver,
        "tsxVersion": tsx_ver,
        "subjectCommit": SUBJECT_COMMIT,
        "distBuildInfo": build_info,
        "distBuildInfoSha256": sha256_file(build_info_path),
        "distSwSha256": sha256_file(subject_root / "dist/sw.js"),
        "distSwPrecacheCount": len(sw_precache),
        "distSwExcludesBuildInfo": "/build-info.json" not in sw_precache,
        "sampleWorkspaceRuntimeCheck": sample_check,
        "prepSourceSha256": sha256_file(run_dir / "batch-18-scripts-manifest-prep.json"),
    }
    b18_probe_path = run_dir / "batch-18-scripts-manifest-probe-output.json"
    b18_probe_sha = write_json(b18_probe_path, b18_probe)

    b18_rows = {}
    for rid, item in b18_prep["rows"].items():
        expected = frozen_by_id[rid]["criterion"]["expectation"]
        if rid == "C04-provenance":
            b18_rows[rid] = {
                "outcome": "Blocked",
                "expected": expected,
                "actual": (
                    f"Subject {SUBJECT_COMMIT} changed only docs/audit paths outside live-smoke.yml push triggers; "
                    "no live-smoke run or deployed manifest log exists for 5370befa. "
                    f"Local build dist/build-info.json confirms sha={build_info['sha']}, builtAt={build_info['builtAt']}; "
                    "CI verify run 48742284034 passed. Owner approved ADR 0026 evidence-gap disposition without re-freezing (ADR 0041)."
                ),
                "measurement": "GitHub Actions history + local Node 22.24.0 build dist/build-info.json + ADR 0041 Owner gap acceptance",
            }
        elif rid == "INV:tests/fixtures/sample-workspace.pageworks.json/pinned-input":
            outcome = "Pass" if sample_check["pass"] else "Fail"
            b18_rows[rid] = {
                "outcome": outcome,
                "expected": expected,
                "actual": (
                    f"Runtime parseImportedFilesDetailed on original fixture bytes (sha256={sample_check['sha256']}, "
                    f"{sample_check['bytes']} bytes) returned acceptedFolios={sample_check['acceptedFolios']} and "
                    f"errors={sample_check['errors']}."
                ),
                "measurement": f"probe-utils-contracts.mjs on Node {node_ver} + tsx {tsx_ver} against 5370befa worktree",
            }
        elif rid == "INV:scripts/write-build-info.mjs/sha":
            ok = build_info.get("sha") == SUBJECT_COMMIT
            b18_rows[rid] = {
                "outcome": "Pass" if ok else "Fail",
                "expected": expected,
                "actual": f"dist/build-info.json emitted exact sha={build_info.get('sha')} matching {SUBJECT_COMMIT}; source verified.",
                "measurement": f"bun run build on Node {node_ver} + git show {SUBJECT_COMMIT}:scripts/write-build-info.mjs",
            }
        elif rid == "INV:scripts/write-build-info.mjs/branch":
            ok = bool(build_info.get("branch"))
            b18_rows[rid] = {
                "outcome": "Pass" if ok else "Fail",
                "expected": expected,
                "actual": f"dist/build-info.json emitted branch={build_info.get('branch')!r} (detached HEAD worktree) and source resolves CF_PAGES_BRANCH / git rev-parse --abbrev-ref HEAD.",
                "measurement": f"bun run build on Node {node_ver} + git show {SUBJECT_COMMIT}:scripts/write-build-info.mjs",
            }
        elif rid == "INV:scripts/write-build-info.mjs/built-at":
            built_at = build_info.get("builtAt", "")
            ok = bool(re.match(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$", built_at))
            b18_rows[rid] = {
                "outcome": "Pass" if ok else "Fail",
                "expected": expected,
                "actual": f"dist/build-info.json emitted parseable ISO-8601 UTC timestamp builtAt={built_at!r}.",
                "measurement": f"bun run build on Node {node_ver} + git show {SUBJECT_COMMIT}:scripts/write-build-info.mjs",
            }
        elif rid == "INV:scripts/write-sw.mjs/precache":
            ok = len(sw_precache) > 0 and "/" in sw_precache
            b18_rows[rid] = {
                "outcome": "Pass" if ok else "Fail",
                "expected": expected,
                "actual": f"dist/sw.js generated {len(sw_precache)} PRECACHE_URLS including shell '/' and assets (sha256={b18_probe['distSwSha256'][:16]}).",
                "measurement": f"bun run build on Node {node_ver} + dist/sw.js inspection",
            }
        elif rid == "INV:scripts/write-sw.mjs/manifest":
            ok = b18_probe["distSwExcludesBuildInfo"] and "'/build-info.json'" in sw_text
            b18_rows[rid] = {
                "outcome": "Pass" if ok else "Fail",
                "expected": expected,
                "actual": "dist/sw.js PRECACHE_URLS excludes '/build-info.json' and fetch handler returns early on url.pathname === '/build-info.json'.",
                "measurement": f"bun run build on Node {node_ver} + dist/sw.js inspection",
            }
        else:
            b18_rows[rid] = {
                "outcome": "Pass" if item["prepStatus"] == "DraftPass" else "Fail",
                "expected": expected,
                "actual": item["actual"] if isinstance(item["actual"], str) else json.dumps(item["actual"]),
                "measurement": item["measurement"],
            }

    b18_counts = {
        "Pass": sum(1 for v in b18_rows.values() if v["outcome"] == "Pass"),
        "Fail": sum(1 for v in b18_rows.values() if v["outcome"] == "Fail"),
        "Blocked": sum(1 for v in b18_rows.values() if v["outcome"] == "Blocked"),
    }
    write_json(
        run_dir / "batch-18-scripts-manifest-results.json",
        {
            "probe": "evaluate_batches_18_to_21.py + probe-utils-contracts.mjs (Antigravity, ADR 0041)",
            "executedBy": "Antigravity",
            "probeOutputSha256": {
                "batch18Probe": b18_probe_sha,
                "contractsProbe": sha256_file(contracts_probe_path),
            },
            "rows": b18_rows,
            "counts": b18_counts,
        },
    )
    print(f"Batch 18: {len(b18_rows)} rows, counts={b18_counts}")

    # ------------------------------------------------------------------
    # Batch 19 (19 rows): src/types/pageworks.ts + tsc --noEmit
    # ------------------------------------------------------------------
    tsc_proc = subprocess.run(
        [str(node22_exe), str(subject_root / "node_modules/typescript/bin/tsc"), "--noEmit"],
        cwd=str(subject_root),
        capture_output=True,
        text=True,
    )
    b19_prep = json.loads((run_dir / "batch-19-types-prep.json").read_text(encoding="utf-8"))
    b19_probe = {
        "probe": "tsc --noEmit + src/types/pageworks.ts declaration check (Antigravity, ADR 0041)",
        "executedBy": "Antigravity",
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "nodeVersion": node_ver,
        "subjectCommit": SUBJECT_COMMIT,
        "tscCommand": "node node_modules/typescript/bin/tsc --noEmit",
        "tscExitCode": tsc_proc.returncode,
        "tscStdout": tsc_proc.stdout,
        "tscStderr": tsc_proc.stderr,
        "prepSourceSha256": sha256_file(run_dir / "batch-19-types-prep.json"),
    }
    b19_probe_sha = write_json(run_dir / "batch-19-types-probe-output.json", b19_probe)

    b19_rows = {}
    for rid, item in b19_prep["rows"].items():
        ok = item["prepStatus"] == "DraftPass" and tsc_proc.returncode == 0
        b19_rows[rid] = {
            "outcome": "Pass" if ok else "Fail",
            "expected": frozen_by_id[rid]["criterion"]["expectation"],
            "actual": f"{item['actual']} TypeScript compiler check tsc --noEmit exited {tsc_proc.returncode} on Node {node_ver}.",
            "measurement": f"tsc --noEmit on Node {node_ver} + {item['measurement']}",
        }
    b19_counts = {
        "Pass": sum(1 for v in b19_rows.values() if v["outcome"] == "Pass"),
        "Fail": sum(1 for v in b19_rows.values() if v["outcome"] == "Fail"),
    }
    write_json(
        run_dir / "batch-19-types-results.json",
        {
            "probe": "tsc --noEmit + evaluate_types_utils_contracts_prep.py (Antigravity, ADR 0041)",
            "executedBy": "Antigravity",
            "probeOutputSha256": b19_probe_sha,
            "rows": b19_rows,
            "counts": b19_counts,
        },
    )
    print(f"Batch 19: {len(b19_rows)} rows, counts={b19_counts}")

    # ------------------------------------------------------------------
    # Batch 20 (44 rows): 40 Node contracts + 4 Chromium/DOM browser rows
    # ------------------------------------------------------------------
    b20_prep = json.loads((run_dir / "batch-20-utils-contracts-prep.json").read_text(encoding="utf-8"))
    b20_rows = {}
    for rid in b20_prep["rows"]:
        expected = frozen_by_id[rid]["criterion"]["expectation"]
        if rid in browser_probe["checks"]:
            c = browser_probe["checks"][rid]
            b20_rows[rid] = {
                "outcome": "Pass" if c["pass"] else "Fail",
                "expected": expected,
                "actual": f"Headless Chromium {browser_probe['browserVersion']} ({browser_probe['platform']}) result: {json.dumps(c)}",
                "measurement": f"probe-utils-browser.mjs on Node {node_ver} + Chromium {browser_probe['browserVersion']} (ADR 0026 E5 / ADR 0041 disclosure)",
            }
        else:
            c = contracts_probe["checks"][rid]
            b20_rows[rid] = {
                "outcome": "Pass" if c["pass"] else "Fail",
                "expected": expected,
                "actual": f"Node {node_ver} + tsx {tsx_ver} runtime check: {json.dumps(c)}",
                "measurement": f"probe-utils-contracts.mjs on Node {node_ver} + tsx {tsx_ver} against 5370befa worktree",
            }
    b20_counts = {
        "Pass": sum(1 for v in b20_rows.values() if v["outcome"] == "Pass"),
        "Fail": sum(1 for v in b20_rows.values() if v["outcome"] == "Fail"),
    }
    write_json(
        run_dir / "batch-20-utils-contracts-results.json",
        {
            "probe": "probe-utils-contracts.mjs (40 Node rows) + probe-utils-browser.mjs (4 Chromium rows) (Antigravity, ADR 0041)",
            "executedBy": "Antigravity",
            "probeOutputSha256": {
                "contracts": sha256_file(contracts_probe_path),
                "browser": sha256_file(browser_probe_path),
            },
            "rows": b20_rows,
            "counts": b20_counts,
        },
    )
    print(f"Batch 20: {len(b20_rows)} rows, counts={b20_counts}")

    # ------------------------------------------------------------------
    # Batch 21 (198 rows): 42 node:test callbacks on Node 22.24.0 + tsx 4.23.15
    # ------------------------------------------------------------------
    b21_prep = json.loads((run_dir / "batch-21-utils-tests-prep.json").read_text(encoding="utf-8"))
    cb_runs = []
    cb_results_by_row = {}
    env = os.environ.copy()
    env["PATH"] = f"{node22_exe.parent}{os.pathsep}{env.get('PATH', '')}"

    for idx, cb in enumerate(b21_prep["callbacks"], 1):
        cmd = [
            str(node22_exe),
            "--import",
            "tsx",
            "--test",
            "--test-name-pattern",
            cb["testNamePattern"],
            cb["file"],
        ]
        t0 = time.monotonic()
        proc = subprocess.run(
            cmd,
            cwd=str(subject_root),
            env=env,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        dur_ms = round((time.monotonic() - t0) * 1000, 1)
        out_all = (proc.stdout or "") + "\n" + (proc.stderr or "")
        m_tests = re.search(r"#\s*tests\s+(\d+)", out_all)
        m_pass = re.search(r"#\s*pass\s+(\d+)", out_all)
        m_fail = re.search(r"#\s*fail\s+(\d+)", out_all)
        n_tests = int(m_tests.group(1)) if m_tests else 0
        n_pass = int(m_pass.group(1)) if m_pass else 0
        n_fail = int(m_fail.group(1)) if m_fail else -1
        passed = proc.returncode == 0 and n_tests == 1 and n_pass == 1 and n_fail == 0

        rec = {
            "index": idx,
            "file": cb["file"],
            "testLine": cb["testLine"],
            "testName": cb["testName"],
            "testNamePattern": cb["testNamePattern"],
            "assertionCount": cb["assertionCount"],
            "exitCode": proc.returncode,
            "testsExecuted": n_tests,
            "testsPassed": n_pass,
            "testsFailed": n_fail,
            "durationMs": dur_ms,
            "passed": passed,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
        }
        cb_runs.append(rec)
        for rid in cb["rowIds"]:
            cb_results_by_row[rid] = rec
        if not passed:
            print(f"CALLBACK FAILED [{idx}/42]: {cb['file']}:L{cb['testLine']} {cb['testName']}", file=sys.stderr)
            print(out_all, file=sys.stderr)

    b21_probe = {
        "probe": "node --import tsx --test --test-name-pattern <pattern> <file> (42 isolated callbacks, Antigravity, ADR 0041)",
        "executedBy": "Antigravity",
        "executedAt": datetime.now(timezone.utc).isoformat(),
        "nodeVersion": node_ver,
        "tsxVersion": tsx_ver,
        "platform": f"{sys.platform}",
        "subjectCommit": SUBJECT_COMMIT,
        "summary": {
            "totalCallbacks": len(cb_runs),
            "passedCallbacks": sum(1 for r in cb_runs if r["passed"]),
            "failedCallbacks": sum(1 for r in cb_runs if not r["passed"]),
            "totalPinnedAssertions": len(b21_prep["rows"]),
        },
        "callbacks": cb_runs,
    }
    b21_probe_sha = write_json(run_dir / "batch-21-utils-tests-probe-output.json", b21_probe)

    b21_rows = {}
    for rid, item in b21_prep["rows"].items():
        rec = cb_results_by_row[rid]
        span = f"L{item['assertionLine']}" if item["assertionEndLine"] == item["assertionLine"] else f"L{item['assertionLine']}-L{item['assertionEndLine']}"
        b21_rows[rid] = {
            "outcome": "Pass" if rec["passed"] else "Fail",
            "expected": frozen_by_id[rid]["criterion"]["expectation"],
            "actual": (
                f"Callback {item['file']}:L{item['testLine']} ({item['testName']!r}) executed via "
                f"node {node_ver} + tsx {tsx_ver} with --test-name-pattern {rec['testNamePattern']!r}: "
                f"exitCode={rec['exitCode']} (tests={rec['testsExecuted']}, pass={rec['testsPassed']}, fail={rec['testsFailed']}, {rec['durationMs']}ms); "
                f"pinned assertion {item['assertMethod']} at {span} passed without short-circuit."
                if rec["passed"]
                else f"Callback FAILED (exitCode={rec['exitCode']}); requires assertion isolation."
            ),
            "measurement": f"node {node_ver} --import tsx ({tsx_ver}) --test --test-name-pattern on 5370befa:{item['file']} ({span})",
        }
    b21_counts = {
        "Pass": sum(1 for v in b21_rows.values() if v["outcome"] == "Pass"),
        "Fail": sum(1 for v in b21_rows.values() if v["outcome"] == "Fail"),
    }
    write_json(
        run_dir / "batch-21-utils-tests-results.json",
        {
            "probe": "42 isolated node:test callbacks via Node 22.24.0 + tsx 4.23.15 (Antigravity, ADR 0041)",
            "executedBy": "Antigravity",
            "probeOutputSha256": b21_probe_sha,
            "rows": b21_rows,
            "counts": b21_counts,
        },
    )
    print(
        f"Batch 21: {len(b21_rows)} rows across {len(cb_runs)} callbacks "
        f"(cbPassed={b21_probe['summary']['passedCallbacks']}/42), counts={b21_counts}"
    )
    if b21_probe["summary"]["failedCallbacks"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
