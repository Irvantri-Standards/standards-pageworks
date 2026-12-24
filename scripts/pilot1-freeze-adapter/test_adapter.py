"""Paired platform-neutral tests for scripts/pilot1-freeze-adapter/adapter.py (PN-04).

Covers:
  (a) Relocated checkouts and output/temp paths containing spaces (pass)
  (b) Absent or invalid --pageworks-root / --design-root (explicit non-zero stop)
  (c) Custom, missing, or unwritable --temp-dir / --out (explicit non-zero stop)
  (d) Disposable test outputs cleaned up in finally / addCleanup
"""

from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

ADAPTER_DIR = Path(__file__).resolve().parent
REPO_ROOT = ADAPTER_DIR.parent.parent
ADAPTER_SCRIPT = ADAPTER_DIR / "adapter.py"

sys.path.insert(0, str(REPO_ROOT / "scripts" / "inspection"))
import inspection_core  # noqa: E402

sys.path.remove(str(REPO_ROOT / "scripts" / "inspection"))
sys.path.insert(0, str(ADAPTER_DIR))
import adapter  # noqa: E402


def _sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _git(repo: Path, *args: str) -> str:
    proc = subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        text=True,
        check=True,
    )
    return proc.stdout.strip()


def _init_repo(repo: Path, files: dict[str, bytes]) -> str:
    repo.mkdir(parents=True, exist_ok=True)
    _git(repo, "init", "-q")
    _git(repo, "config", "user.name", "Test User")
    _git(repo, "config", "user.email", "test@example.invalid")
    _git(repo, "config", "core.autocrlf", "false")
    for rel_path, content in files.items():
        target = repo / rel_path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
    _git(repo, "add", ".")
    _git(repo, "commit", "-q", "-m", "fixture commit")
    return _git(repo, "rev-parse", "HEAD")


def _build_synthetic_workspace(base: Path) -> tuple[Path, Path, Path, Path]:
    """Create relocated synthetic pageworks & design repos with spaces in all paths."""
    pageworks = base / "relocated pageworks repo"
    design = base / "relocated design repo"
    out_dir = base / "output dir with spaces"
    temp_dir = base / "temp dir with spaces"
    temp_dir.mkdir(parents=True, exist_ok=True)

    # Copy real inspection modules so adapter exercises genuine helpers.
    src_insp = REPO_ROOT / "scripts" / "inspection"
    dst_insp = pageworks / "scripts" / "inspection"
    dst_insp.mkdir(parents=True, exist_ok=True)
    for mod in ("inspection_core.py", "local_trust.py", "local_files.py", "local_git.py"):
        shutil.copy2(src_insp / mod, dst_insp / mod)

    design_doc = b"# Synthetic Design Standard\n"
    design_sha = _sha256(design_doc)
    design_commit = _init_repo(design, {"01_Standards/synthetic.md": design_doc})

    schema_bytes = b'{"title": "synthetic-schema"}\n'
    schema_sha = _sha256(schema_bytes)
    policy_bytes = b"policy text\n"
    policy_sha = _sha256(policy_bytes)
    inventory_bytes = b"export const ok = true;\n"
    inventory_sha = _sha256(inventory_bytes)
    manifest_bytes = b'{"build": "synthetic"}\n'
    manifest_sha = _sha256(manifest_bytes)
    auth_bytes = b"authority\n"
    auth_sha = _sha256(auth_bytes)
    cap_bytes = b"capability\n"
    cap_sha = _sha256(cap_bytes)

    pw_commit = _init_repo(
        pageworks,
        {
            "docs/audits/framework/ledger.schema.json": schema_bytes,
            "docs/policy.txt": policy_bytes,
            "src/index.ts": inventory_bytes,
            "docs/manifest.json": manifest_bytes,
            "docs/authority.txt": auth_bytes,
            "docs/capability.txt": cap_bytes,
        },
    )

    draft_dir = pageworks / "docs" / "audits" / "framework" / "pilot1-freeze-draft"
    draft_dir.mkdir(parents=True, exist_ok=True)
    fixtures_dir = pageworks / "docs" / "audits" / "framework" / "pilot1-freeze-package" / "fixtures"
    fixtures_dir.mkdir(parents=True, exist_ok=True)

    catalog_text = json.dumps({"catalog": "synthetic"}, indent=2) + "\n"
    (draft_dir / "catalog.json").write_bytes(catalog_text.encode("utf-8"))

    fixture_refs = []
    for fid in ("populated", "figures", "storage"):
        payload = json.dumps({"fixture": fid}).encode("utf-8")
        (fixtures_dir / f"{fid}.json").write_bytes(payload)
        fixture_refs.append(
            {
                "id": fid,
                "variant": "pilot1-r1",
                "reference": {
                    "kind": "artifact",
                    "namespace": "standards-pageworks/pilot1",
                    "revision": f"{fid}-r1",
                    "objectId": f"{fid}.json",
                    "sha256": _sha256(payload),
                },
            }
        )

    plan_facts = {
        "fixturePins": [],
        "policy": {"allowedContextDigests": []},
        "definitionRef": {"sha256": ""},
    }
    plan_text = (
        "# Synthetic Plan\n\n"
        "<!-- inspection-plan-facts:0.2.0-pilot -->\n"
        "```json\n"
        + json.dumps(plan_facts, indent=2)
        + "\n```\n"
        "<!-- /inspection-plan-facts -->\n"
    )
    (draft_dir / "plan-draft.md").write_bytes(plan_text.encode("utf-8"))

    row_context = {"mode": "synthetic", "profile": "test"}
    ledger = {
        "kind": "run",
        "runId": "SYNTHETIC-PILOT-1",
        "revision": 1,
        "scopeRevision": 1,
        "state": "draft",
        "schemaVersion": "0.2.0-pilot",
        "schemaRef": {
            "kind": "git-file",
            "namespace": adapter.PAGEWORKS_NS,
            "revision": pw_commit,
            "commit": pw_commit,
            "path": "docs/audits/framework/ledger.schema.json",
            "sha256": schema_sha,
        },
        "definitionRef": {
            "kind": "artifact",
            "namespace": "standards-pageworks/pilot1",
            "revision": "draft-r1",
            "objectId": "catalog.json",
            "sha256": _sha256(catalog_text.encode("utf-8")),
        },
        "planRef": {
            "kind": "artifact",
            "namespace": "standards-pageworks/pilot1",
            "revision": "plan-r1",
            "objectId": "plan-draft.md",
            "sha256": _sha256(plan_text.encode("utf-8")),
        },
        "pins": {
            "subjectRef": {
                "kind": "git-commit",
                "namespace": adapter.PAGEWORKS_NS,
                "revision": pw_commit,
                "commit": pw_commit,
            },
            "criteriaRefs": [
                {
                    "kind": "git-file",
                    "namespace": adapter.DESIGN_NS,
                    "revision": design_commit,
                    "commit": design_commit,
                    "path": "01_Standards/synthetic.md",
                    "sha256": design_sha,
                }
            ],
            "build": {
                "manifestRef": {
                    "kind": "artifact",
                    "namespace": "standards-pageworks/pilot1",
                    "revision": "build-r1",
                    "objectId": "manifest.json",
                    "sha256": manifest_sha,
                }
            },
        },
        "policy": {
            "policyRefs": [
                {
                    "kind": "artifact",
                    "namespace": "standards-pageworks/pilot1",
                    "revision": "pol-r1",
                    "objectId": "policy.txt",
                    "sha256": policy_sha,
                }
            ],
            "allowedContextDigests": [inspection_core.digest(row_context)],
        },
        "fixturePins": fixture_refs,
        "inventory": [
            {
                "id": "inv-1",
                "reference": {
                    "kind": "git-file",
                    "namespace": adapter.PAGEWORKS_NS,
                    "revision": pw_commit,
                    "commit": pw_commit,
                    "path": "src/index.ts",
                    "sha256": inventory_sha,
                },
            }
        ],
        "exclusions": [],
        "roles": {
            "approver": {
                "principalId": "owner-synthetic",
                "authorityRef": {
                    "kind": "artifact",
                    "namespace": "standards-pageworks/pilot1",
                    "revision": "auth-r1",
                    "objectId": "authority.txt",
                    "sha256": auth_sha,
                },
                "capabilityRefs": [
                    {
                        "kind": "artifact",
                        "namespace": "standards-pageworks/pilot1",
                        "revision": "cap-r1",
                        "objectId": "capability.txt",
                        "sha256": cap_sha,
                    }
                ],
            }
        },
        "rows": [
            {
                "id": "row-1",
                "disposition": "N/A",
                "overrides": False,
                "definition": {"id": "def-1"},
                "context": row_context,
            }
        ],
    }
    (draft_dir / "ledger-draft.json").write_bytes(
        (json.dumps(ledger, indent=2) + "\n").encode("utf-8")
    )
    return pageworks, design, out_dir, temp_dir


def _run_cli(*cli_args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [sys.executable, "-B", str(ADAPTER_SCRIPT), *cli_args],
        capture_output=True,
        text=True,
    )


class Pilot1FreezeAdapterTests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp_root = Path(tempfile.mkdtemp(prefix="pn04 adapter test "))
        self.addCleanup(self._cleanup_tmp)
        self.pageworks, self.design, self.out_dir, self.temp_dir = _build_synthetic_workspace(
            self._tmp_root
        )

    def _cleanup_tmp(self) -> None:
        adapter._rmtree_force(self._tmp_root)

    def test_no_hardcoded_user_or_tmp_paths_in_adapter(self) -> None:
        source = ADAPTER_SCRIPT.read_text(encoding="utf-8")
        # Any home folder counts, not one name. The samples are joined so that this
        # file does not contain the paths it looks for.
        home_path = r"/(?:home|Users)/[\w.-]"
        temp_path = r"/tmp/"
        self.assertRegex("/".join(("REPO='", "home", "user", "repo'")), home_path)
        self.assertRegex("/".join(("OUT='", "tmp", "out'")), temp_path)
        self.assertNotRegex(source, home_path)
        self.assertNotRegex(source, temp_path)

    def test_build_requires_git_before_creating_output(self) -> None:
        out = self.out_dir / "missing git"
        with mock.patch.dict("os.environ", {"PATH": str(self.temp_dir)}):
            result = _run_cli("build", "--pageworks-root", str(self.pageworks),
                              "--design-root", str(self.design), "--out", str(out))
        self.assertEqual(result.returncode, 2)
        self.assertIn("Git", result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        self.assertFalse(out.exists())

    def test_relocated_paths_with_spaces_end_to_end(self) -> None:
        draft_dir = self.pageworks / "docs" / "audits" / "framework" / "pilot1-freeze-draft"
        orig_ledger = (draft_dir / "ledger-draft.json").read_bytes()
        orig_plan = (draft_dir / "plan-draft.md").read_bytes()

        # 1. pin-fixtures writes updated copies into --out without modifying drafts.
        pin_out = self.out_dir / "pinned drafts"
        pin_proc = _run_cli(
            "pin-fixtures",
            "--pageworks-root",
            str(self.pageworks),
            "--out",
            str(pin_out),
            "--temp-dir",
            str(self.temp_dir),
        )
        self.assertEqual(pin_proc.returncode, 0, msg=pin_proc.stderr)
        pin_summary = json.loads(pin_proc.stdout)
        self.assertEqual(pin_summary["allowedContextDigests"], 1)
        self.assertEqual(pin_summary["fixturePins"], 3)
        self.assertTrue((pin_out / "ledger-draft.json").is_file())
        self.assertTrue((pin_out / "plan-draft.md").is_file())
        self.assertEqual((draft_dir / "ledger-draft.json").read_bytes(), orig_ledger)
        self.assertEqual((draft_dir / "plan-draft.md").read_bytes(), orig_plan)

        # 2. mkatt writes attestation facts JSON to file path with spaces.
        att_file = self.out_dir / "attestation facts.json"
        mk_proc = _run_cli(
            "mkatt",
            "--pageworks-root",
            str(self.pageworks),
            "--out",
            str(att_file),
            "--temp-dir",
            str(self.temp_dir),
            "--decided-at",
            "2026-12-22T00:00:00+00:00",
            "--statement",
            "Synthetic owner attestation",
        )
        self.assertEqual(mk_proc.returncode, 0, msg=mk_proc.stderr)
        att_data = json.loads(att_file.read_text(encoding="utf-8"))
        self.assertEqual(att_data["decision"], "freeze")
        self.assertEqual(att_data["coveredIds"], ["SYNTHETIC-PILOT-1", "row-1"])

        # 3. build assembles freeze artifacts from relocated git repos + custom temp dir.
        build_out = self.out_dir / "freeze bundle"
        build_proc = _run_cli(
            "build",
            "--pageworks-root",
            str(self.pageworks),
            "--design-root",
            str(self.design),
            "--out",
            str(build_out),
            "--temp-dir",
            str(self.temp_dir),
            "--attestation",
            str(att_file),
        )
        self.assertEqual(build_proc.returncode, 0, msg=build_proc.stderr)
        summary = json.loads(build_proc.stdout)
        self.assertGreater(summary["refs"], 0)
        self.assertEqual(summary["receipts"], summary["refs"])
        for expected in ("resolver.json", "trust.json", "ledger-frozen.json", "m/attestation.json"):
            self.assertTrue((build_out / expected).is_file(), f"missing {expected}")
        resolver = json.loads((build_out / "resolver.json").read_text(encoding="utf-8"))
        self.assertIn(adapter.PAGEWORKS_NS, resolver["gitObjects"])
        self.assertIn(adapter.DESIGN_NS, resolver["gitObjects"])
        # Transient unpack dirs must be cleaned up.
        self.assertEqual(list(self.temp_dir.iterdir()), [])

    def test_absent_or_invalid_pageworks_root_fails_nonzero(self) -> None:
        missing = self._tmp_root / "does not exist"
        proc = _run_cli(
            "mkatt",
            "--pageworks-root",
            str(missing),
            "--out",
            str(self.out_dir / "att.json"),
            "--decided-at",
            "2026-12-22T00:00:00+00:00",
            "--statement",
            "test",
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("--pageworks-root does not exist", proc.stderr)

        empty_dir = self._tmp_root / "empty pageworks"
        empty_dir.mkdir()
        proc2 = _run_cli(
            "build",
            "--pageworks-root",
            str(empty_dir),
            "--design-root",
            str(self.design),
            "--out",
            str(self.out_dir / "out"),
        )
        self.assertNotEqual(proc2.returncode, 0)
        self.assertIn("missing required module", proc2.stderr)

    def test_absent_or_invalid_design_root_fails_nonzero(self) -> None:
        missing_design = self._tmp_root / "missing design"
        proc = _run_cli(
            "build",
            "--pageworks-root",
            str(self.pageworks),
            "--design-root",
            str(missing_design),
            "--out",
            str(self.out_dir / "out"),
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("--design-root does not exist", proc.stderr)

        non_git_design = self._tmp_root / "not a git repo"
        non_git_design.mkdir()
        proc2 = _run_cli(
            "build",
            "--pageworks-root",
            str(self.pageworks),
            "--design-root",
            str(non_git_design),
            "--out",
            str(self.out_dir / "out"),
        )
        self.assertNotEqual(proc2.returncode, 0)
        self.assertIn("not a valid git repository", proc2.stderr)

    def test_missing_file_or_unwritable_temp_dir_fails_nonzero(self) -> None:
        missing_temp = self._tmp_root / "missing temp"
        proc = _run_cli(
            "mkatt",
            "--pageworks-root",
            str(self.pageworks),
            "--out",
            str(self.out_dir / "att.json"),
            "--temp-dir",
            str(missing_temp),
            "--decided-at",
            "2026-12-22T00:00:00+00:00",
            "--statement",
            "test",
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("--temp-dir does not exist", proc.stderr)

        temp_as_file = self._tmp_root / "temp-is-file.txt"
        temp_as_file.write_text("x", encoding="utf-8")
        proc2 = _run_cli(
            "build",
            "--pageworks-root",
            str(self.pageworks),
            "--design-root",
            str(self.design),
            "--out",
            str(self.out_dir / "out"),
            "--temp-dir",
            str(temp_as_file),
        )
        self.assertNotEqual(proc2.returncode, 0)
        self.assertIn("--temp-dir is not a directory", proc2.stderr)

        with mock.patch.object(
            adapter.tempfile, "TemporaryDirectory", side_effect=PermissionError("read-only")
        ):
            with self.assertRaises(adapter.AdapterError) as ctx:
                adapter._validate_temp_dir(str(self.temp_dir))
        self.assertIn("--temp-dir is not writable", str(ctx.exception))

    def test_invalid_or_protected_out_dir_fails_nonzero(self) -> None:
        out_as_file = self._tmp_root / "out-is-file.txt"
        out_as_file.write_text("x", encoding="utf-8")
        proc = _run_cli(
            "build",
            "--pageworks-root",
            str(self.pageworks),
            "--design-root",
            str(self.design),
            "--out",
            str(out_as_file),
        )
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("not a directory", proc.stderr)

        # Refuse writing inside the frozen audit package directory.
        protected_out = (
            self.pageworks / "docs" / "audits" / "framework" / "pilot1-freeze-package" / "bad"
        )
        proc2 = _run_cli(
            "pin-fixtures",
            "--pageworks-root",
            str(self.pageworks),
            "--out",
            str(protected_out),
        )
        self.assertNotEqual(proc2.returncode, 0)
        self.assertIn("frozen audit package", proc2.stderr)

        with mock.patch.object(
            adapter.tempfile, "TemporaryDirectory", side_effect=PermissionError("read-only")
        ):
            with self.assertRaises(adapter.AdapterError) as ctx:
                adapter._prepare_out_dir(str(self.out_dir / "ro"), self.pageworks)
        self.assertIn("--out is not writable", str(ctx.exception))

    def test_cleanup_removes_disposable_outputs(self) -> None:
        disposable = Path(tempfile.mkdtemp(prefix="pn04 cleanup check "))
        try:
            pageworks, design, out_dir, temp_dir = _build_synthetic_workspace(disposable)
            proc = _run_cli(
                "build",
                "--pageworks-root",
                str(pageworks),
                "--design-root",
                str(design),
                "--out",
                str(out_dir),
                "--temp-dir",
                str(temp_dir),
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
            self.assertTrue((out_dir / "ledger-frozen.json").is_file())
        finally:
            adapter._rmtree_force(disposable)
        self.assertFalse(disposable.exists())


if __name__ == "__main__":
    unittest.main()
