import copy
import hashlib
import os
import tempfile
import unittest
import zlib
from pathlib import Path

from fixtures import TIME, Synthetic
from history import all_changes_listed, compare_attempts, value_digest, ABSENT
from inspection_core import (
    Diagnostics, canonical, decision_digest, digest, ledger_digest, marked_facts, runtime, sha, without,
)
from local_trust import identity
from local_git import Objects
from validate import check


class Semantics(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()

    def setUp(self):
        if os.name != "nt" and not hasattr(os, "O_NOFOLLOW"):
            self.skipTest("Descriptor-relative no-follow operations are unavailable")
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.fixture = Synthetic(self.root)

    def assert_mode(self, expected, mode="freeze"):
        diagnostics, inspection = check(self.fixture.write(mode))
        self.assertEqual(diagnostics.code, expected, diagnostics.document())
        return inspection

    def test_sv03_sv04_sv11_c201_c203_c211_freeze_plan_and_portability(self):
        self.assert_mode(0)
        plan = self.root / "plan.data"
        plan.write_bytes(plan.read_bytes() + b"\n")
        self.assert_mode(2)

    def test_c203_facts_reject_duplicate_or_unknown_markers(self):
        from inspection_core import Failure

        plan = (self.root / "plan.data").read_bytes()
        self.assertIsInstance(marked_facts(plan, "plan"), dict)
        for extra in (plan, b"<!-- inspection-plan-facts:0.7.0-pilot -->\n"):
            with self.assertRaises(Failure):
                marked_facts(plan + extra, "plan")

    def test_sv01_sv02_c205_c210_identity_and_catalog_snapshot(self):
        run = self.fixture.run
        row = run["rows"][0]
        twin = copy.deepcopy(row)
        twin["id"] += "-second"
        run["rows"].append(twin)
        run["inventory"][0]["rowIds"].append(twin["id"])
        self.assert_mode(2)
        run["rows"].pop()
        run["inventory"][0]["rowIds"].pop()
        row["definition"]["method"] = "Changed execution method"
        self.assert_mode(2)

    def test_sv05_c202_unpinned_trust(self):
        options = self.fixture.write()
        options.trust_sha256 = None
        diagnostics, _ = check(options)
        self.assertEqual(diagnostics.code, 3, diagnostics.document())

    def test_sv06_c204_c212_working_execution_and_evidence(self):
        self.fixture.execute()
        self.assert_mode(0)
        evidence = self.fixture.run["rows"][0]["attempts"][0]["result"]["evidence"][0]["reference"]
        entry = self.fixture.entries[identity(evidence)]
        entry["proofRefs"].clear()
        self.assert_mode(3)
        (self.root / "evidence.data").write_bytes(b"tampered")
        self.assert_mode(2)

    def test_sv06_material_path_escape_and_symlink(self):
        ref = self.fixture.run["fixturePins"][0]["reference"]
        entry = self.fixture.entries[identity(ref)]
        entry["relativePath"] = "../fixture.data"
        self.assert_mode(2)
        entry["relativePath"] = "link"
        (self.root / "link").symlink_to(self.root / "fixture.data")
        self.assert_mode(2)

    def test_c204_scope_drift(self):
        self.fixture.execute()
        self.fixture.run["rows"][0]["context"]["edition"] = "changed scope"
        self.assert_mode(2)

    def test_c205_prerequisite_to_execution_preserves_order(self):
        row = self.fixture.run["rows"][0]
        blocker = {"id": "B1", "kind": "prerequisite", "recordedAt": "2026-12-09T00:00:00Z",
                   "outcome": "Blocked", "blocker": {"ownerId": "synthetic-owner",
                   "prerequisite": "Synthetic", "retryCondition": "Synthetic"}}
        row.update(disposition="Blocked", currentAttemptId="B1", attempts=[blocker])
        self.fixture.run["frozenRef"] = self.fixture.baseline
        old = self.fixture.add("blocked-working", canonical(self.fixture.run))
        self.fixture.proof(old, {"snapshot", "history"})
        self.fixture.execute()
        self.fixture.history[0]["workingHead"] = old
        row["attempts"].insert(0, blocker)
        self.assert_mode(0)
        row["attempts"].reverse()
        self.assert_mode(2)

    def test_sv07_c206_c207_unregistered_history(self):
        self.fixture.execute()
        self.fixture.history.clear()
        self.assert_mode(3)
        self.fixture.run["revision"] = 2
        self.assert_mode(2)

    def test_c206_scope_revision_retains_prior_material_and_resets_row(self):
        self.fixture.execute()
        run = self.fixture.run
        previous_baseline = self.fixture.baseline
        previous = self.fixture.add("old-working", canonical(run))
        previous_scope = run["scopeDigest"]
        self.fixture.history[0]["workingHead"] = previous
        row = run["rows"][0]
        run.pop("frozenRef")
        row.pop("currentAttemptId")
        row.update(disposition="Pending", attempts=[])
        row["context"]["edition"] = "Synthetic corrected scope"
        run["policy"]["allowedContextDigests"] = [digest(row["context"])]
        run["scopeRevision"] = 2
        self.fixture.freeze()
        self.fixture.proof(previous_baseline, {"snapshot", "history"})
        self.fixture.proof(previous, {"snapshot", "history"})
        covered = [run["runId"], row["id"]]
        review = self.fixture.attest("scope-change", "freeze-v1", run["scopeDigest"], covered, "reviewer")
        run["scopeChange"] = {
            "previousFrozenRef": previous_baseline, "previousLedgerRef": previous,
            "previousScopeRevision": 1, "previousScopeDigest": previous_scope,
            "reason": "Synthetic context change", "reviewRef": review,
            "changes": [{"rowId": row["id"], "action": "reset", "reason": "Synthetic",
                         "priorAttemptIds": ["A1"]}],
        }
        self.fixture.history.append({"runId": run["runId"], "scopeRevision": 2,
                                     "workingHead": None, "finalizedHead": None})
        self.assert_mode(0)
        self.fixture.entries[identity(review)]["proofRefs"].clear()
        self.assert_mode(3)
        run["scopeChange"]["changes"][0]["priorAttemptIds"] = []
        self.assert_mode(2)

    def test_fr180_01_corrective_snapshot_carries_prior_attempt_decisions(self):
        fixture = self.fixture
        run = fixture.run
        fixture.execute()
        row = run["rows"][0]
        criterion = run["pins"]["criteriaRefs"][0]
        evidence = {
            "id": "E2", "reference": fixture.add("evidence-2"), "classification": "restricted",
            "sanitization": "Synthetic", "retention": "Synthetic",
            "trace": {"rowId": row["id"], "attemptId": "A2", "criterionRef": criterion,
                      "fixtureIds": row["fixtureVariant"]["fixtureIds"]},
        }
        fixture.proof(evidence["reference"],
                      {"integrity", "access", "retention", "sanitization", "relevance",
                       "actual-execution"},
                      digest([row["id"], "A2", evidence]))
        attempt = {
            "id": "A2", "kind": "execution", "recordedAt": TIME, "outcome": "Pass",
            "execution": {"subjectRef": run["pins"]["subjectRef"],
                          "executorId": "synthetic-inspector",
                          "fixturePins": run["fixturePins"], "timestamp": TIME,
                          "tool": "synthetic", "toolVersion": "1"},
            "result": {"expected": row["definition"]["criterion"]["expectation"],
                       "actual": "Synthetic correction", "measurement": "Synthetic",
                       "grade": "Measured", "reproduction": "Synthetic",
                       "evidence": [evidence], "findingIds": [], "issueRefs": []},
            "supersedes": "A1", "correctionReason": "Synthetic correction",
        }
        covered = [row["id"], "A2"]
        content = {"rowId": row["id"], "attempt": attempt}
        attempt["reviewRef"] = fixture.attest(
            "attempt-correction", "decision-v1",
            decision_digest(run, "attempt-correction", covered, content), covered, "reviewer")
        row["attempts"].append(attempt)
        selection = {"rowId": row["id"], "currentAttemptId": "A1",
                     "attempts": [without(item, "reviewRef") for item in row["attempts"]]}
        row["currentAttemptId"] = "A1"
        row["selectionReviewRef"] = fixture.attest(
            "attempt-selection", "decision-v1",
            decision_digest(run, "attempt-selection", [row["id"], "A1"], selection),
            [row["id"], "A1"], "reviewer")
        fixture.finalize()
        self.assert_mode(0, "finalized")
        prior_report = run["reportRef"]
        previous = fixture.add("fr18001-finalized-one", canonical(run))
        fixture.proof(previous, {"snapshot", "history"})
        fixture.history[0].update(workingHead=previous, finalizedHead=previous)
        rationale = "Synthetic corrected rationale"
        reason = "Synthetic correction trace"
        run["correctionOf"] = {
            "snapshotRef": previous, "runId": run["runId"], "revision": run["revision"],
            "ledgerDigest": run["finalization"]["ledgerDigest"], "reason": reason,
            "changes": [{"pointer": "/finalization/rationale", "reason": reason,
                         "beforeDigest": value_digest(run["finalization"]["rationale"]),
                         "afterDigest": value_digest(rationale)}],
        }
        run["revision"] += 1
        fixture.finalize(rationale=rationale)
        fixture.proof(prior_report, {"prior-report-comparison"},
                      digest([prior_report, run["reportRef"], reason]))
        self.assert_mode(0, "finalized")

    def test_fr180_02_future_predecessor_rejected(self):
        fixture = self.fixture
        fixture.execute()
        fixture.finalize()
        run = fixture.run
        run["finalization"]["decidedAt"] = "2026-12-31T00:00:00Z"
        run["finalization"]["ledgerDigest"] = ledger_digest(run)
        prior_report = run["reportRef"]
        previous = fixture.add("fr18002-finalized", canonical(run))
        fixture.proof(previous, {"snapshot", "history"})
        fixture.history[0].update(workingHead=previous, finalizedHead=previous)
        rationale = "Synthetic corrected rationale"
        reason = "Synthetic correction trace"
        run["correctionOf"] = {
            "snapshotRef": previous, "runId": run["runId"], "revision": run["revision"],
            "ledgerDigest": run["finalization"]["ledgerDigest"], "reason": reason,
            "changes": [{"pointer": "/finalization/rationale", "reason": reason,
                         "beforeDigest": value_digest(run["finalization"]["rationale"]),
                         "afterDigest": value_digest(rationale)}],
        }
        run["revision"] += 1
        fixture.finalize(rationale=rationale)
        fixture.proof(prior_report, {"prior-report-comparison"},
                      digest([prior_report, run["reportRef"], reason]))
        self.assert_mode(2, "finalized")

    def test_fr180_03_non_qualified_rejects_qualified_gaps(self):
        self.fixture.execute()
        gap = {"rowId": "NONEXISTENT-ROW", "impact": "Synthetic",
               "ownerId": "synthetic-owner", "retryCondition": "Synthetic"}
        self.fixture.finalize(assurance="Insufficient", gaps=[gap])
        self.assert_mode(2, "finalized")

    def test_fr180_03_non_qualified_without_gaps_accepted(self):
        self.fixture.execute()
        self.fixture.finalize(assurance="Insufficient")
        self.assert_mode(0, "finalized")

    def test_c207_corrective_snapshot_uses_registered_predecessor(self):
        self.fixture.execute()
        self.fixture.finalize()
        run = self.fixture.run
        prior_report = run["reportRef"]
        previous = self.fixture.add("finalized-one", canonical(run))
        self.fixture.proof(previous, {"snapshot", "history"})
        self.fixture.history[0].update(workingHead=previous, finalizedHead=previous)
        rationale = "Synthetic corrected rationale"
        reason = "Synthetic correction trace"
        run["correctionOf"] = {
            "snapshotRef": previous, "runId": run["runId"], "revision": run["revision"],
            "ledgerDigest": run["finalization"]["ledgerDigest"], "reason": reason,
            "changes": [{"pointer": "/finalization/rationale", "reason": reason,
                         "beforeDigest": value_digest(run["finalization"]["rationale"]),
                         "afterDigest": value_digest(rationale)}],
        }
        run["revision"] += 1
        self.fixture.finalize(rationale=rationale)
        self.fixture.proof(prior_report, {"prior-report-comparison"},
                           digest([prior_report, run["reportRef"], reason]))
        self.assert_mode(0, "finalized")
        self.fixture.history[0]["finalizedHead"] = self.fixture.baseline
        self.assert_mode(2, "finalized")

    def test_c210_individually_approved_flag_override(self):
        row = self.fixture.run["rows"][0]
        row["overrides"] = [{"field": "mandatory", "original": False, "effective": True,
                             "rationale": "Synthetic owner decision"}]
        self.fixture.freeze()
        self.assert_mode(0)
        approval = self.fixture.run["approvalRef"]
        self.fixture.entries[identity(approval)]["proofRefs"].clear()
        self.assert_mode(3)

    def test_sv07_append_only_lineage_and_null_pointer(self):
        diagnostics = Diagnostics("freeze")

        class Inspection:
            need = diagnostics.require

        prior = {"rows": [{"id": "row", "disposition": "Blocked",
                           "attempts": [{"id": "A", "outcome": "Blocked"}]}]}
        current = copy.deepcopy(prior)
        current["rows"][0]["attempts"].append({"id": "B", "outcome": "Pass"})
        compare_attempts(Inspection(), prior, current, "/rows")
        self.assertEqual(diagnostics.code, 0)
        current["rows"][0]["attempts"].reverse()
        compare_attempts(Inspection(), prior, current, "/rows")
        self.assertEqual(diagnostics.code, 2)
        self.assertNotEqual(value_digest(None), value_digest(ABSENT))
        self.assertTrue(all_changes_listed({"rows": [1]}, {"rows": [2]}, {("rows", "0")}))
        self.assertFalse(all_changes_listed({"rows": [1]}, {"rows": [2]}, set()))

    def test_sv12_c214_report_recommendation(self):
        self.fixture.execute(failed=True)
        evidence = self.fixture.add("finding-evidence")
        self.fixture.proof(evidence, {"finding-trace", "access", "retention"})
        finding = {"id": "F1", "rowIds": [self.fixture.run["rows"][0]["id"]], "severity": "Critical",
                   "priority": "Required", "status": "Open", "newShallBreach": False,
                   "awaitingProtectedAuthorization": False, "dueDate": None, "evidenceRefs": [evidence],
                   "decisionRefs": [], "kind": "Non-Conformity"}
        self.fixture.finalize("Blocked", [finding])
        self.assert_mode(0, "finalized")

    def test_c214_wrong_recommendation_rejected_with_valid_digests(self):
        self.fixture.execute()
        self.fixture.finalize("Blocked")
        self.assert_mode(2, "finalized")

    def test_c208_wrong_digest_and_c216_subject_material_missing(self):
        self.fixture.run["scopeDigest"] = "0" * 64
        self.assert_mode(2)
        self.fixture.run["scopeDigest"] = next(r["binding"] for r in self.fixture.receipts
                                               if "actual-subject" in r["checks"])
        (self.root / "subject.data").unlink()
        self.assert_mode(3)

    def test_c216_historical_git_blob_uses_commit_tree(self):
        objects = self.root / "objects"

        def put(kind, data):
            material = f"{kind} {len(data)}\0".encode() + data
            key = hashlib.sha1(material).hexdigest()
            location = objects / key[:2] / key[2:]
            location.parent.mkdir(parents=True, exist_ok=True)
            location.write_bytes(zlib.compress(material))
            return key

        def commit(data):
            blob = put("blob", data)
            tree = put("tree", b"100644 publication.pdf\0" + bytes.fromhex(blob))
            return put("commit", b"tree " + tree.encode() + b"\n\nSynthetic\n")

        old_bytes = b"old synthetic publication\n"
        old = commit(old_bytes)
        new_bytes = b"new synthetic publication\n"
        new = commit(new_bytes)
        self.assertEqual(Objects(objects, old).paths(), {"publication.pdf"})
        self.assertEqual(sha(Objects(objects, old).file(["publication.pdf"])), sha(old_bytes))
        self.assertNotEqual(sha(Objects(objects, new).file(["publication.pdf"])), sha(old_bytes))
