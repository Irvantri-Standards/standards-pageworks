"""Reproducible read-only pre-execution probe/evaluator for PAGEWORKS-PILOT1-200 Batch 21.

Covers all 198 pinned `INV:src/utils/*.test.ts/*` Node assertion rows across 5 test files
and 42 `node:test` callbacks (`exportFiles.test.ts`, `exportScope.test.ts`,
`pdfFinish.test.ts`, `preflight.test.ts`, `storage.test.ts`).

Reads the frozen subject commit `5370befa4c5236036cdce9fa3c8fe098252de9cf` directly via
`git show` without modifying `ledger-frozen.json` or `attempts-draft.json`.

IMPORTANT: This script produces pre-execution evidence preparation (`-prep.json`), NOT
formal Inspector execution. Per `CONTINUE.md` and `ADR 0037`, Claude remains the named
Inspector in the frozen Ledger until the Repository Owner records a role decision on
Issue #200, and runtime execution of the 42 callbacks requires the authorized toolchain
(`Node 22.24.0` + `tsx 4.23.15`) on a clean worktree of `5370befa`.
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
CI_VERIFY_RUN_5370BEFA = "https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/48742284034"

CLAUSE_RE = re.compile(r"^test at L(\d+), assertion at L(\d+)$")
ASSERT_METHOD_RE = re.compile(r"\b(assert\.[A-Za-z0-9_]+)\s*\(")
JS_REGEX_META_RE = re.compile(r"([.*+?^${}()|[\]\\])")


def git_show_text(repo_root: Path, rev: str, path: str) -> tuple[str, str]:
    raw = subprocess.check_output(
        ["git", "-C", str(repo_root), "show", f"{rev}:{path}"]
    )
    return raw.decode("utf-8"), hashlib.sha256(raw).hexdigest()


def escape_js_regex(text: str) -> str:
    return JS_REGEX_META_RE.sub(r"\\\1", text)


def parse_test_declaration(line: str) -> tuple[str | None, bool]:
    m = re.search(r"test\(\s*'([^']+)'", line) or re.search(r'test\(\s*"([^"]+)"', line)
    if not m:
        return None, False
    is_async = bool(re.search(r",\s*async\s*\(", line))
    return m.group(1), is_async


def extract_assertion_statement(lines: list[str], start_line: int) -> tuple[str, int]:
    """Extract the full balanced `assert.*(...)` statement starting at 1-based `start_line`."""
    idx = start_line - 1
    first = lines[idx]
    m = ASSERT_METHOD_RE.search(first)
    if not m:
        return first.strip(), start_line

    # Scan from the opening '(' of assert.<method>(...) tracking string literals and parens.
    depth = 0
    in_quote: str | None = None
    escaped = False
    end_idx = idx
    parts: list[str] = []

    for cur_idx in range(idx, min(len(lines), idx + 30)):
        line = lines[cur_idx]
        scan = line[m.start():] if cur_idx == idx else line
        parts.append(scan.strip())
        for ch in scan:
            if in_quote:
                if escaped:
                    escaped = False
                elif ch == "\\":
                    escaped = True
                elif ch == in_quote:
                    in_quote = None
            else:
                if ch in ("'", '"', "`"):
                    in_quote = ch
                elif ch == "(":
                    depth += 1
                elif ch == ")":
                    depth -= 1
                    if depth == 0:
                        end_idx = cur_idx
                        stmt = " ".join(parts)
                        stmt = re.sub(r"\s+", " ", stmt).strip()
                        return stmt, end_idx + 1
        end_idx = cur_idx

    stmt = re.sub(r"\s+", " ", " ".join(parts)).strip()
    return stmt, end_idx + 1


def main() -> None:
    repo_root = Path(__file__).resolve().parents[4]
    run_dir = Path(__file__).resolve().parent
    frozen = json.loads(
        (
            repo_root
            / "docs/audits/framework/pilot1-freeze-package/frozen/ledger-frozen.json"
        ).read_text(encoding="utf-8")
    )

    executed_ids: set[str] = set()
    for p in glob.glob(str(run_dir / "batch-*-results.json")):
        executed_ids.update(
            json.loads(Path(p).read_text(encoding="utf-8")).get("rows", {}).keys()
        )

    b18_ids = set(
        json.loads((run_dir / "batch-18-scripts-manifest-prep.json").read_text(encoding="utf-8"))
        .get("rows", {})
        .keys()
    )
    b19_ids = set(
        json.loads((run_dir / "batch-19-types-prep.json").read_text(encoding="utf-8"))
        .get("rows", {})
        .keys()
    )
    b20_ids = set(
        json.loads((run_dir / "batch-20-utils-contracts-prep.json").read_text(encoding="utf-8"))
        .get("rows", {})
        .keys()
    )
    prior_prep_ids = b18_ids | b19_ids | b20_ids

    file_cache: dict[str, tuple[list[str], str]] = {}
    ref_sha_cache: dict[tuple[str, str], str] = {}
    file_criterion_refs: dict[str, set[str]] = {}
    rows_out: dict[str, dict] = {}
    callbacks_map: dict[tuple[str, int], dict] = {}
    group_counts: dict[str, int] = {}
    file_row_counts: dict[str, int] = {}
    file_cb_lines: dict[str, set[int]] = {}

    for entry in frozen["rows"]:
        d = entry["definition"]
        rid = d["id"]
        if rid in executed_ids or ".test.ts" not in rid:
            continue
        if rid in prior_prep_ids:
            raise RuntimeError(f"Row {rid} overlaps with prior prep batches 18-20")

        crit = d["criterion"]
        src = crit["source"]
        if src not in file_cache:
            text, sha = git_show_text(repo_root, SUBJECT_COMMIT, src)
            file_cache[src] = (text.splitlines(), sha)
        lines, sha = file_cache[src]

        issues: list[str] = []
        crit_ver = crit.get("version", "")
        crit_ref = crit.get("ref", "")
        if crit_ver != crit_ref or not crit_ref:
            issues.append(f"criterion version/ref mismatch: {crit_ver!r}/{crit_ref!r}")
        else:
            ref_key = (crit_ref, src)
            if ref_key not in ref_sha_cache:
                _, r_sha = git_show_text(repo_root, crit_ref, src)
                ref_sha_cache[ref_key] = r_sha
            if ref_sha_cache[ref_key] != sha:
                issues.append(
                    f"source bytes differ between criterion ref {crit_ref[:8]} "
                    f"({ref_sha_cache[ref_key][:16]}) and subject {SUBJECT_COMMIT[:8]} ({sha[:16]})"
                )
            file_criterion_refs.setdefault(src, set()).add(crit_ref)

        cm = CLAUSE_RE.match(crit.get("clause", ""))
        if not cm:
            issues.append(f"unexpected clause format: {crit.get('clause')!r}")
            tl, al = -1, -1
        else:
            tl, al = int(cm.group(1)), int(cm.group(2))

        tname: str | None = None
        is_async = False
        assert_method = ""
        assertion_stmt = ""
        assert_end_line = al

        if 1 <= tl <= len(lines):
            tname, is_async = parse_test_declaration(lines[tl - 1])
            if not tname:
                issues.append(f"no test(...) declaration found at {src}:L{tl}")
        else:
            issues.append(f"testLine {tl} out of bounds for {src} ({len(lines)} lines)")

        subject_name = d["subject"].split(" \u00b7 ", 1)[1] if " \u00b7 " in d["subject"] else ""
        if tname and tname != subject_name:
            issues.append(f"test name mismatch: source={tname!r} vs subject={subject_name!r}")

        if 1 <= al <= len(lines):
            am = ASSERT_METHOD_RE.search(lines[al - 1])
            if not am:
                issues.append(f"no assert.* call found at {src}:L{al}")
            else:
                assert_method = am.group(1)
            assertion_stmt, assert_end_line = extract_assertion_statement(lines, al)
        else:
            issues.append(f"assertionLine {al} out of bounds for {src} ({len(lines)} lines)")

        prep_status = "NeedsCheck" if issues else "StaticVerifiedNeedsUnitRuntime"
        line_span = f"L{al}" if assert_end_line == al else f"L{al}-L{assert_end_line}"

        if not issues:
            ref_note = (
                f"criterion ref {crit_ref[:8]} byte-identical to subject {SUBJECT_COMMIT[:8]}"
                if crit_ref != SUBJECT_COMMIT
                else f"criterion ref matches subject {SUBJECT_COMMIT[:8]}"
            )
            actual = (
                f"Pinned source verified in {src} (sha256={sha[:16]}; {ref_note}): "
                f"node:test callback at L{tl} ({tname!r}) contains {assert_method} at {line_span}. "
                "Runtime execution with Node 22.24.0 + tsx 4.23.15 (and assertion isolation if an "
                "earlier assertion stops the callback) remains for formal Inspector execution."
            )
        else:
            actual = "Verification issues: " + "; ".join(issues)

        rows_out[rid] = {
            "prepStatus": prep_status,
            "group": d["group"],
            "file": src,
            "criterionRef": crit_ref,
            "testLine": tl,
            "testName": tname or subject_name,
            "assertionLine": al,
            "assertionEndLine": assert_end_line,
            "assertMethod": assert_method,
            "assertionStatement": assertion_stmt,
            "expected": crit["expectation"],
            "actual": actual,
            "measurement": f"git show {SUBJECT_COMMIT}:{src} (L{tl}, {line_span})",
        }

        group_counts[d["group"]] = group_counts.get(d["group"], 0) + 1
        file_row_counts[src] = file_row_counts.get(src, 0) + 1
        file_cb_lines.setdefault(src, set()).add(tl)

        cb_key = (src, tl)
        if cb_key not in callbacks_map:
            effective_name = tname or subject_name
            escaped_pattern = f"^{escape_js_regex(effective_name)}$"
            callbacks_map[cb_key] = {
                "file": src,
                "group": d["group"],
                "testLine": tl,
                "testName": effective_name,
                "isAsync": is_async,
                "hasRegexMetacharacters": bool(JS_REGEX_META_RE.search(effective_name)),
                "testNamePattern": escaped_pattern,
                "runCommand": f"node --import tsx --test --test-name-pattern '{escaped_pattern}' {src}",
                "assertionCount": 0,
                "assertionLines": [],
                "rowIds": [],
            }
        cb = callbacks_map[cb_key]
        cb["assertionCount"] += 1
        cb["assertionLines"].append(al)
        cb["rowIds"].append(rid)

    all_frozen_ids = {r["definition"]["id"] for r in frozen["rows"]}
    accounted_ids = executed_ids | prior_prep_ids | set(rows_out.keys())
    unaccounted_ids = sorted(all_frozen_ids - accounted_ids)
    if unaccounted_ids:
        raise RuntimeError(f"Unaccounted frozen rows remain: {len(unaccounted_ids)} ({unaccounted_ids[:5]})")

    files_summary = {}
    for src in sorted(file_cache.keys()):
        lines, sha = file_cache[src]
        total_tests_in_file = sum(1 for ln in lines if re.match(r"^\s*test\(", ln))
        total_asserts_in_file = sum(1 for ln in lines if "assert." in ln)
        crit_refs = sorted(file_criterion_refs.get(src, set()))
        files_summary[src] = {
            "sha256": sha,
            "criterionRefs": crit_refs,
            "byteIdenticalAtSubject": all(ref_sha_cache[(r, src)] == sha for r in crit_refs),
            "lineCount": len(lines),
            "frozenCallbacks": len(file_cb_lines[src]),
            "totalCallbacksInFile": total_tests_in_file,
            "frozenAssertions": file_row_counts[src],
            "totalAssertLinesInFile": total_asserts_in_file,
        }

    counts: dict[str, int] = {}
    for v in rows_out.values():
        counts[v["prepStatus"]] = counts.get(v["prepStatus"], 0) + 1

    callbacks_list = [callbacks_map[k] for k in sorted(callbacks_map.keys())]
    regex_meta_count = sum(1 for cb in callbacks_list if cb["hasRegexMetacharacters"])

    payload = {
        "status": "draft-prep-not-inspector-execution",
        "preparedBy": "Antigravity",
        "subjectCommit": SUBJECT_COMMIT,
        "scopeDigest": SCOPE_DIGEST,
        "note": (
            "Pre-execution evidence preparation for all 198 Batch 21 INV:src/utils/*.test.ts pinned "
            "assertion rows across 5 test files and 42 node:test callbacks. Does not alter "
            "ledger-frozen.json or attempts-draft.json; formal Inspector execution on authorized "
            "Node 22.24.0 + tsx 4.23.15 (with assertion isolation if an earlier assertion stops a "
            "callback), Drive evidence upload, and Owner signing remain separate."
        ),
        "historicalCiReference": {
            "runUrl": CI_VERIFY_RUN_5370BEFA,
            "headSha": SUBJECT_COMMIT,
            "step": "Run unit tests (node:test)",
            "conclusion": "success",
            "caveat": (
                "Historical CI verify pass on 5370befa corroborates test-suite health only; it does "
                "not substitute for formal Inspector execution on Node 22.24.0 + tsx 4.23.15 or "
                "per-assertion evidence capture."
            ),
        },
        "counts": counts,
        "groupCounts": dict(sorted(group_counts.items())),
        "callbackSummary": {
            "totalCallbacks": len(callbacks_list),
            "asyncCallbacks": sum(1 for cb in callbacks_list if cb["isAsync"]),
            "callbacksWithRegexMetacharacters": regex_meta_count,
            "isolationRule": (
                "Per HANDOFF.md: keep a result for each pinned assertion; if an earlier assertion "
                "stops a callback, isolate the remaining assertions before assigning outcomes."
            ),
        },
        "files": files_summary,
        "remainingCoverageSummary": {
            "totalFrozenRows": len(all_frozen_ids),
            "executedBatches01To17": len(executed_ids),
            "prepBatch18ScriptsManifest": len(b18_ids),
            "prepBatch19Types": len(b19_ids),
            "prepBatch20UtilsContracts": len(b20_ids),
            "prepBatch21UtilsTests": len(rows_out),
            "totalAccounted": len(accounted_ids),
            "unaccountedRemaining": len(unaccounted_ids),
        },
        "callbacks": callbacks_list,
        "rows": rows_out,
    }

    out_path = run_dir / "batch-21-utils-tests-prep.json"
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(
        f"Batch 21: {len(rows_out)} rows across {len(files_summary)} files / "
        f"{len(callbacks_list)} callbacks (regexMeta={regex_meta_count}), "
        f"counts={counts}, totalAccounted={len(accounted_ids)}/{len(all_frozen_ids)}"
    )


if __name__ == "__main__":
    main()
