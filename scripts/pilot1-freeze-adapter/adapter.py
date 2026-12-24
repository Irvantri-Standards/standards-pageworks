#!/usr/bin/env python3
"""Platform-neutral, non-destructive adapter for the Pilot 1 freeze tools (PN-04).

Wraps the logic of the frozen audit scripts in
``docs/audits/framework/pilot1-freeze-package/tools/{build.py,mkatt.py,pin_fixtures_and_contexts.py}``
without modifying any file inside ``docs/audits/framework/pilot1-freeze-package/`` or
``docs/audits/framework/pilot1-freeze-draft/``.

All paths are supplied explicitly via CLI flags with zero hardcoded user home or
temporary directory paths:
  - ``--pageworks-root``: path to the standards-pageworks checkout
  - ``--design-root``: path to the standards-design checkout (required for ``build``)
  - ``--out``: output directory (``build``, ``pin-fixtures``) or file (``mkatt``)
  - ``--temp-dir``: optional existing writable directory for transient files

Draft adapter only; produces nothing authoritative without Repository Owner attestation.
"""

from __future__ import annotations

import argparse
import copy
import hashlib
import importlib
import json
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

PAGEWORKS_NS = "github.com/Irvantri-Standards/standards-pageworks"
DESIGN_NS = "github.com/Irvantri-Standards/standards-design"
DRAFT_REL = Path("docs") / "audits" / "framework" / "pilot1-freeze-draft"
PACKAGE_REL = Path("docs") / "audits" / "framework" / "pilot1-freeze-package"
FIXTURES_REL = PACKAGE_REL / "fixtures"
PLAN_FACTS_RE = re.compile(
    r"(<!-- inspection-plan-facts:0\.2\.0-pilot -->\r?\n```json\r?\n)(.*?)(\r?\n```)",
    re.S,
)
DEFAULT_FIXTURE_IDS = ("populated", "figures", "storage")
FROZEN_TIMESTAMP = "2026-12-12T00:00:00+00:00"


class AdapterError(Exception):
    """Explicit configuration, path, or execution failure."""


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _is_within(child: Path, parent: Path) -> bool:
    try:
        child.resolve().relative_to(parent.resolve())
        return True
    except ValueError:
        return False


def _validate_dir(raw: str, label: str, *, must_exist: bool = True) -> Path:
    if not raw or not raw.strip():
        raise AdapterError(f"{label} must not be empty.")
    path = Path(raw).expanduser().resolve()
    if must_exist:
        if not path.exists():
            raise AdapterError(f"{label} does not exist: {path}")
        if not path.is_dir():
            raise AdapterError(f"{label} is not a directory: {path}")
    return path


def _validate_pageworks_root(raw: str, draft_override: str | None) -> tuple[Path, Path]:
    root = _validate_dir(raw, "--pageworks-root")
    insp_dir = root / "scripts" / "inspection"
    for required in ("inspection_core.py", "local_trust.py"):
        if not (insp_dir / required).is_file():
            raise AdapterError(
                f"--pageworks-root is missing required module scripts/inspection/{required}: {root}"
            )
    draft_dir = _validate_dir(draft_override, "--draft-dir") if draft_override else root / DRAFT_REL
    if not (draft_dir / "ledger-draft.json").is_file():
        raise AdapterError(f"Draft directory is missing ledger-draft.json: {draft_dir}")
    return root, draft_dir


def _validate_design_root(raw: str, *, required_git: bool) -> Path:
    root = _validate_dir(raw, "--design-root")
    if required_git:
        if shutil.which("git") is None:
            raise AdapterError("Git is required for build. Install Git and make it available on PATH.")
        proc = subprocess.run(
            ["git", "-C", str(root), "rev-parse", "--git-dir"],
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            raise AdapterError(f"--design-root is not a valid git repository: {root}")
    return root


def _ensure_not_frozen_package(out_path: Path, pageworks_root: Path) -> None:
    package_dir = pageworks_root / PACKAGE_REL
    if _is_within(out_path, package_dir):
        raise AdapterError(
            f"--out must not write inside the frozen audit package ({package_dir}): {out_path}"
        )


def _probe_writable_dir(directory: Path, label: str) -> None:
    """Confirm directory writability with a real create/remove probe (cross-platform)."""
    try:
        with tempfile.TemporaryDirectory(prefix="pilot1-probe-", dir=directory):
            pass
    except OSError as exc:
        raise AdapterError(f"{label} is not writable ({directory}): {exc}") from exc


def _validate_temp_dir(raw: str | None) -> Path | None:
    if raw is None:
        return None
    temp_dir = _validate_dir(raw, "--temp-dir", must_exist=True)
    _probe_writable_dir(temp_dir, "--temp-dir")
    return temp_dir


def _prepare_out_dir(raw: str, pageworks_root: Path) -> Path:
    out_dir = _validate_dir(raw, "--out", must_exist=False)
    _ensure_not_frozen_package(out_dir, pageworks_root)
    if out_dir.exists() and not out_dir.is_dir():
        raise AdapterError(f"--out exists and is not a directory: {out_dir}")
    try:
        out_dir.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        raise AdapterError(f"Cannot create --out directory ({out_dir}): {exc}") from exc
    _probe_writable_dir(out_dir, "--out")
    return out_dir


def _prepare_out_file(raw: str, pageworks_root: Path) -> Path:
    if not raw or not raw.strip():
        raise AdapterError("--out must not be empty.")
    out_file = Path(raw).expanduser().resolve()
    _ensure_not_frozen_package(out_file, pageworks_root)
    if out_file.exists() and out_file.is_dir():
        raise AdapterError(f"--out must be a file path, not a directory: {out_file}")
    try:
        out_file.parent.mkdir(parents=True, exist_ok=True)
    except OSError as exc:
        raise AdapterError(f"Cannot create parent directory for --out ({out_file.parent}): {exc}") from exc
    _probe_writable_dir(out_file.parent, "--out parent directory")
    return out_file


def _write_bytes_atomic(target: Path, data: bytes) -> None:
    tmp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            mode="wb", prefix=".pilot1-write-", dir=target.parent, delete=False
        ) as handle:
            tmp_path = Path(handle.name)
            handle.write(data)
        os.replace(tmp_path, target)
        tmp_path = None
    except OSError as exc:
        raise AdapterError(f"Failed to write output file ({target}): {exc}") from exc
    finally:
        if tmp_path is not None and tmp_path.exists():
            tmp_path.unlink(missing_ok=True)


def _load_inspection_helpers(pageworks_root: Path) -> tuple[Any, Any]:
    insp_dir = str((pageworks_root / "scripts" / "inspection").resolve())
    inserted = False
    if insp_dir not in sys.path:
        sys.path.insert(0, insp_dir)
        inserted = True
    try:
        for name in ("inspection_core", "local_trust", "local_files", "local_git"):
            if name in sys.modules:
                del sys.modules[name]
        inspection_core = importlib.import_module("inspection_core")
        local_trust = importlib.import_module("local_trust")
        return inspection_core, local_trust
    except Exception as exc:
        raise AdapterError(f"Failed to load inspection modules from {insp_dir}: {exc}") from exc
    finally:
        if inserted and insp_dir in sys.path:
            sys.path.remove(insp_dir)


def _read_json(path: Path) -> Any:
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise AdapterError(f"Failed to read JSON file ({path}): {exc}") from exc


def _rmtree_force(path: Path) -> None:
    """Remove a directory tree cleanly on Windows where git objects are read-only."""

    def _onexc(func: Any, target: str, exc: BaseException) -> None:
        if isinstance(exc, PermissionError):
            os.chmod(target, stat.S_IWRITE | stat.S_IREAD)
            func(target)
        else:
            raise exc

    if path.exists():
        shutil.rmtree(path, onexc=_onexc)


def _git_output(repo: Path, args: list[str], *, input_bytes: bytes | None = None) -> bytes:
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        input=input_bytes,
        capture_output=True,
    )
    if proc.returncode != 0:
        detail = proc.stderr.decode("utf-8", errors="replace").strip()
        raise AdapterError(f"git {' '.join(args)} failed in {repo}: {detail}")
    return proc.stdout


def cmd_build(args: argparse.Namespace) -> dict[str, Any]:
    pageworks_root, draft_dir = _validate_pageworks_root(args.pageworks_root, args.draft_dir)
    if not args.design_root:
        raise AdapterError("--design-root is required for build.")
    design_root = _validate_design_root(args.design_root, required_git=True)
    temp_base = _validate_temp_dir(args.temp_dir)
    out_dir = _prepare_out_dir(args.out, pageworks_root)

    # Confirm pageworks root is a valid git repo when git refs are needed.
    inspection_core, local_trust = _load_inspection_helpers(pageworks_root)
    freeze_payload = inspection_core.freeze_payload
    projection = inspection_core.projection
    digest = inspection_core.digest
    references = local_trust.references
    identity = local_trust.identity

    ledger = _read_json(draft_dir / "ledger-draft.json")
    scope = projection("freeze-v1", freeze_payload(ledger))
    repos = {
        PAGEWORKS_NS: pageworks_root,
        DESIGN_NS: design_root,
    }

    artifact_index: dict[str, Path] = {}
    docs_dir = pageworks_root / "docs"
    if docs_dir.is_dir():
        for base, _, filenames in os.walk(docs_dir):
            for name in sorted(filenames):
                candidate = Path(base) / name
                try:
                    artifact_index.setdefault(sha256_hex(candidate.read_bytes()), candidate)
                except OSError:
                    continue
    for raw_extra in args.extra or ():
        extra_path = Path(raw_extra).expanduser().resolve()
        if not extra_path.is_file():
            raise AdapterError(f"Extra artifact file does not exist: {extra_path}")
        artifact_index.setdefault(sha256_hex(extra_path.read_bytes()), extra_path)

    materials_dir = out_dir / "m"
    materials_dir.mkdir(parents=True, exist_ok=True)

    approval = None
    facts = None
    if args.attestation:
        att_path = Path(args.attestation).expanduser().resolve()
        if not att_path.is_file():
            raise AdapterError(f"Attestation file does not exist: {att_path}")
        att_bytes = att_path.read_bytes()
        try:
            facts = json.loads(att_bytes.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise AdapterError(f"Invalid attestation JSON ({att_path}): {exc}") from exc
        att_copy = materials_dir / "attestation.json"
        _write_bytes_atomic(att_copy, att_bytes)
        att_sha = sha256_hex(att_bytes)
        approval = {
            "kind": "attestation",
            "namespace": "standards-pageworks/pilot1",
            "revision": "freeze-r1",
            "objectId": "freeze-attestation.json",
            "sha256": att_sha,
            "label": "Owner freeze attestation",
        }
        artifact_index[att_sha] = att_copy

    frozen = copy.deepcopy(ledger)
    frozen["state"] = "frozen"
    frozen["scopeDigest"] = scope
    if approval:
        frozen["approvalRef"] = approval

    categories: dict[str, dict[str, Any]] = {}

    def add(ref: dict[str, Any], checks: set[str], binding: str = scope, principal: str | None = None) -> None:
        key = identity(ref)
        entry = categories.setdefault(key, {"ref": ref, "rcp": {}})
        entry["rcp"].setdefault((binding, principal), set()).update(checks)

    add(ledger["schemaRef"], {"provenance"})
    add(ledger["definitionRef"], {"provenance"})
    add(ledger["planRef"], {"narrative", "approved-plan", "inventory-reconciliation"})
    add(ledger["pins"]["subjectRef"], {"provenance", "actual-subject"})
    for ref in ledger["pins"]["criteriaRefs"]:
        add(ref, {"provenance", "criterion-status"})
    for ref in ledger["policy"]["policyRefs"]:
        add(ref, {"approved-policy"})
    for fixture in ledger["fixturePins"]:
        add(fixture["reference"], {"provenance", "actual-fixture"})
    for item in ledger["inventory"]:
        add(item["reference"], {"provenance", "subject-inventory"})
    add(ledger["pins"]["build"]["manifestRef"], {"provenance", "build-parity"})
    for role, role_entry in ledger["roles"].items():
        add(role_entry["authorityRef"], {"authority", role}, principal=role_entry["principalId"])
        for cap_ref in role_entry["capabilityRefs"]:
            add(cap_ref, {"capability"}, principal=role_entry["principalId"])
    if approval and facts is not None:
        add(approval, {"authority", "independence", "freeze"}, binding=digest(facts), principal=facts["actorId"])

    for ref in references(freeze_payload(ledger)):
        if identity(ref) not in categories:
            raise AdapterError(f"Uncovered reference in freeze payload: {ref}")

    def read_blob(ref: dict[str, Any]) -> bytes:
        kind = ref["kind"]
        if kind == "git-file":
            repo = repos.get(ref["namespace"])
            if repo is None:
                raise AdapterError(f"Unsupported git namespace: {ref['namespace']}")
            return _git_output(repo, ["show", f"{ref['commit']}:{ref['path']}"])
        if kind == "git-commit":
            repo = repos.get(ref["namespace"])
            if repo is None:
                raise AdapterError(f"Unsupported git namespace: {ref['namespace']}")
            return _git_output(repo, ["cat-file", "commit", ref["commit"]])
        source = artifact_index.get(ref["sha256"])
        if source is None:
            raise AdapterError(f"Artifact not found for objectId={ref.get('objectId')} sha256={ref['sha256']}")
        return source.read_bytes()

    entries: list[dict[str, Any]] = []
    receipts: list[dict[str, Any]] = []
    for index, (key, cat) in enumerate(categories.items(), start=1):
        ref = cat["ref"]
        data = read_blob(ref)
        if "sha256" in ref and sha256_hex(data) != ref["sha256"]:
            raise AdapterError(
                f"Digest mismatch for {ref.get('path') or ref.get('objectId')}: "
                f"expected {ref['sha256']}, got {sha256_hex(data)}"
            )
        rel_path = f"m/{index}.bin"
        _write_bytes_atomic(out_dir / rel_path, data)
        proofs: list[str] = []
        for (binding, principal), checks in cat["rcp"].items():
            rid = f"r{len(receipts) + 1}"
            receipts.append(
                {
                    "id": rid,
                    "verifier": "owner-bootstrap-process",
                    "principal": principal or "claude-pageworks-200-inspector",
                    "time": facts["decidedAt"] if facts else FROZEN_TIMESTAMP,
                    "identityDigest": key,
                    "byteDigest": sha256_hex(data),
                    "checks": sorted(checks | {"immutable"}),
                    "binding": binding,
                }
            )
            proofs.append(rid)
        entries.append({"identity": ref, "relativePath": rel_path, "proofRefs": proofs})

    needed_commits: dict[str, set[str]] = {}
    for ref in references(freeze_payload(ledger)):
        if ref["kind"].startswith("git-"):
            needed_commits.setdefault(ref["namespace"], set()).add(ref["commit"])

    git_objects: dict[str, str] = {}
    unpack_parent = temp_base if temp_base is not None else out_dir
    for namespace, commits in sorted(needed_commits.items()):
        repo = repos.get(namespace)
        if repo is None:
            raise AdapterError(f"Unsupported git namespace: {namespace}")
        rel_dir = f"g/{namespace.split('/')[-1]}"
        target_dir = out_dir / rel_dir
        target_dir.mkdir(parents=True, exist_ok=True)
        objs = _git_output(repo, ["rev-list", "--objects", *sorted(commits)])
        pack = _git_output(repo, ["pack-objects", "--stdout"], input_bytes=objs)
        tmp_repo = Path(tempfile.mkdtemp(prefix="pilot1-git-", dir=unpack_parent))
        try:
            subprocess.run(["git", "init", "-q", "--bare", str(tmp_repo)], check=True)
            subprocess.run(
                ["git", "-C", str(tmp_repo), "unpack-objects", "-q"],
                input=pack,
                capture_output=True,
                check=True,
            )
            shutil.copytree(
                tmp_repo / "objects",
                target_dir,
                dirs_exist_ok=True,
                ignore=shutil.ignore_patterns("pack", "info"),
            )
        finally:
            _rmtree_force(tmp_repo)
        git_objects[namespace] = rel_dir

    resolver_bytes = (json.dumps({"entries": entries, "gitObjects": git_objects}, indent=2) + "\n").encode("utf-8")
    _write_bytes_atomic(out_dir / "resolver.json", resolver_bytes)

    trust = {
        "process": "owner-bootstrap-process",
        "verifiers": [
            {
                "id": "owner-bootstrap-process",
                "method": "Repository Owner written assertion (Claude working session, 2026-12-12) under ADR 0030",
                "from": "2026-12-11T00:00:00+00:00",
                "until": "2027-12-31T00:00:00+00:00",
            }
        ],
        "receipts": receipts,
        "history": [
            {
                "runId": ledger["runId"],
                "scopeRevision": ledger["scopeRevision"],
                "workingHead": None,
                "finalizedHead": None,
            }
        ],
    }
    trust_bytes = (json.dumps(trust, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    _write_bytes_atomic(out_dir / "trust.json", trust_bytes)

    frozen_bytes = (json.dumps(frozen, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
    _write_bytes_atomic(out_dir / "ledger-frozen.json", frozen_bytes)

    return {
        "scopeDigest": scope,
        "trustSha256": sha256_hex(trust_bytes),
        "refs": len(categories),
        "receipts": len(receipts),
    }


def cmd_mkatt(args: argparse.Namespace) -> dict[str, Any]:
    pageworks_root, draft_dir = _validate_pageworks_root(args.pageworks_root, args.draft_dir)
    if args.design_root:
        _validate_design_root(args.design_root, required_git=False)
    _validate_temp_dir(args.temp_dir)
    out_file = _prepare_out_file(args.out, pageworks_root)

    inspection_core, _ = _load_inspection_helpers(pageworks_root)
    ledger = _read_json(draft_dir / "ledger-draft.json")
    scope = inspection_core.projection("freeze-v1", inspection_core.freeze_payload(ledger))
    covered = (
        [ledger["runId"]]
        + [entry["inventoryId"] for entry in ledger["exclusions"]]
        + [row["definition"]["id"] for row in ledger["rows"] if row["overrides"]]
        + [row["id"] for row in ledger["rows"] if row["disposition"] == "N/A"]
    )
    facts = {
        "factsVersion": "0.2.0-pilot",
        "decision": "freeze",
        "runId": ledger["runId"],
        "scopeRevision": ledger["scopeRevision"],
        "revision": ledger["revision"],
        "actorId": ledger["roles"]["approver"]["principalId"],
        "role": "approver",
        "decidedAt": args.decided_at,
        "subjectRef": ledger["pins"]["subjectRef"],
        "planRef": ledger["planRef"],
        "schemaRef": ledger["schemaRef"],
        "definitionRef": ledger["definitionRef"],
        "scopeDigest": scope,
        "targetType": "freeze-v1",
        "targetDigest": scope,
        "coveredIds": covered,
        "evidenceRefs": [],
        "statement": args.statement,
    }
    _write_bytes_atomic(out_file, (json.dumps(facts, indent=2, ensure_ascii=False) + "\n").encode("utf-8"))
    return {"coveredIds": len(covered), "out": str(out_file)}


def cmd_pin_fixtures(args: argparse.Namespace) -> dict[str, Any]:
    pageworks_root, draft_dir = _validate_pageworks_root(args.pageworks_root, args.draft_dir)
    if args.design_root:
        _validate_design_root(args.design_root, required_git=False)
    _validate_temp_dir(args.temp_dir)
    out_dir = _prepare_out_dir(args.out, pageworks_root)

    fixtures_dir = (
        _validate_dir(args.fixtures_dir, "--fixtures-dir")
        if args.fixtures_dir
        else _validate_dir(str(pageworks_root / FIXTURES_REL), "fixtures directory")
    )
    catalog_path = draft_dir / "catalog.json"
    plan_path = draft_dir / "plan-draft.md"
    for required in (catalog_path, plan_path):
        if not required.is_file():
            raise AdapterError(f"Draft directory is missing required file: {required}")

    inspection_core, _ = _load_inspection_helpers(pageworks_root)
    digest = inspection_core.digest

    ledger = _read_json(draft_dir / "ledger-draft.json")
    catalog_text = catalog_path.read_text(encoding="utf-8")
    plan_text = plan_path.read_text(encoding="utf-8")
    match = PLAN_FACTS_RE.search(plan_text)
    if match is None:
        raise AdapterError(f"Could not find inspection-plan-facts JSON block in {plan_path}")
    plan = json.loads(match.group(2))

    existing_ids = {pin["id"] for pin in ledger["fixturePins"]}
    for fixture_id in DEFAULT_FIXTURE_IDS:
        if fixture_id in existing_ids:
            continue
        fixture_file = fixtures_dir / f"{fixture_id}.json"
        if not fixture_file.is_file():
            raise AdapterError(f"Missing fixture file: {fixture_file}")
        pin = {
            "id": fixture_id,
            "variant": "pilot1-r1",
            "reference": {
                "kind": "artifact",
                "namespace": "standards-pageworks/pilot1",
                "revision": f"{fixture_id}-r1",
                "objectId": f"{fixture_id}.json",
                "sha256": sha256_hex(fixture_file.read_bytes()),
            },
        }
        for container in (ledger["fixturePins"], plan["fixturePins"]):
            container.append(copy.deepcopy(pin))

    allowed = sorted({digest(row["context"]) for row in ledger["rows"]})
    ledger["policy"]["allowedContextDigests"] = allowed
    plan["policy"]["allowedContextDigests"] = allowed

    catalog_sha = sha256_hex(catalog_text.encode("utf-8"))
    ledger["definitionRef"]["sha256"] = catalog_sha
    plan["definitionRef"]["sha256"] = catalog_sha

    updated_plan = (
        plan_text[: match.start(2)]
        + json.dumps(plan, indent=2, ensure_ascii=False)
        + plan_text[match.end(2) :]
    )
    _write_bytes_atomic(out_dir / "plan-draft.md", updated_plan.encode("utf-8"))
    ledger["planRef"]["sha256"] = sha256_hex(updated_plan.encode("utf-8"))
    _write_bytes_atomic(
        out_dir / "ledger-draft.json",
        (json.dumps(ledger, indent=2, ensure_ascii=False) + "\n").encode("utf-8"),
    )
    return {
        "allowedContextDigests": len(allowed),
        "fixturePins": len(ledger["fixturePins"]),
        "out": str(out_dir),
    }


def _add_common_args(parser: argparse.ArgumentParser, *, design_required: bool) -> None:
    parser.add_argument("--pageworks-root", required=True, help="Path to standards-pageworks checkout.")
    parser.add_argument(
        "--design-root",
        required=design_required,
        help="Path to standards-design checkout (required for build).",
    )
    parser.add_argument("--out", required=True, help="Output directory (or file path for mkatt).")
    parser.add_argument(
        "--temp-dir",
        default=None,
        help="Optional existing writable directory for transient working files.",
    )
    parser.add_argument(
        "--draft-dir",
        default=None,
        help="Optional draft directory override (defaults to <pageworks-root>/docs/audits/framework/pilot1-freeze-draft).",
    )


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Parameterized Pilot 1 freeze adapter (PN-04).")
    sub = parser.add_subparsers(dest="command", required=True)

    p_build = sub.add_parser("build", help="Assemble freeze resolver, trust file, and frozen ledger into --out.")
    _add_common_args(p_build, design_required=True)
    p_build.add_argument("--attestation", default=None, help="Optional attestation facts JSON file.")
    p_build.add_argument("--extra", nargs="*", default=[], help="Optional extra artifact files to index.")
    p_build.set_defaults(handler=cmd_build)

    p_mkatt = sub.add_parser("mkatt", help="Generate freeze attestation facts JSON at --out.")
    _add_common_args(p_mkatt, design_required=False)
    p_mkatt.add_argument("--decided-at", required=True, help="ISO-8601 decision timestamp.")
    p_mkatt.add_argument("--statement", required=True, help="Owner attestation statement text.")
    p_mkatt.set_defaults(handler=cmd_mkatt)

    p_pin = sub.add_parser(
        "pin-fixtures",
        help="Compute fixture and context digests and write updated drafts into --out (non-destructive).",
    )
    _add_common_args(p_pin, design_required=False)
    p_pin.add_argument(
        "--fixtures-dir",
        default=None,
        help="Optional fixtures directory override (defaults to <pageworks-root>/docs/audits/framework/pilot1-freeze-package/fixtures).",
    )
    p_pin.set_defaults(handler=cmd_pin_fixtures)

    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    try:
        args = parser.parse_args(argv)
        result = args.handler(args)
    except AdapterError as exc:
        print(f"error: {exc}", file=sys.stderr)
        return 2
    except subprocess.CalledProcessError as exc:
        print(f"error: command failed ({exc.cmd}): {exc}", file=sys.stderr)
        return 2
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
