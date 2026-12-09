"""Synthetic bundle builders. No material represents an inspection outcome."""

import copy
import sys
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1]
FRAMEWORK = SCRIPTS.parents[1] / "docs" / "audits" / "framework"
sys.path.insert(0, str(SCRIPTS))

from inspection_core import VERSION, canonical, digest, freeze_payload, only, projection, sha, strict_json, without
from local_trust import identity

TIME = "2026-12-09T00:00:00Z"
HASH = "a" * 64


def framework(name):
    return (FRAMEWORK / name).read_bytes()


def example(name="publication"):
    return strict_json(framework(f"example-{name}-ledger.json"))


def artifact(name, data=b"synthetic\n", kind="artifact"):
    return {"kind": kind, "namespace": "synthetic", "revision": "synthetic-v1",
            "objectId": name, "sha256": sha(data)}


def markdown(kind, facts):
    return (f"# Synthetic {kind}\n\n<!-- inspection-{kind}-facts:{VERSION} -->\n```json\n".encode()
            + canonical(facts) + f"\n```\n<!-- /inspection-{kind}-facts -->\n".encode())


class Synthetic:
    """Write a tiny graph and separately assemble an externally pinned synthetic trust bundle."""

    def __init__(self, root):
        self.root = root
        self.entries = {}
        self.receipts = []
        self.run = example()
        run = self.run
        run.update(runId="TEST-SYNTHETIC", state="frozen", exampleOnly=False)
        row = run["rows"][0]
        row["context"]["measurementTool"] = "synthetic-tool"
        row["fixtureVariant"]["id"] = "synthetic-variant"
        base = row["definition"]
        base["criterion"]["ref"] = "synthetic-v1"
        fixtures = [{"id": "example-publication", "variant": "synthetic-variant",
                     "reference": self.add("fixture")}]
        run["fixturePins"] = fixtures
        subject, criterion = self.add("subject"), self.add("criterion")
        run["pins"] = {"subjectRef": subject, "criteriaRefs": [criterion]}
        run["inventory"][0]["reference"] = subject
        run["policy"].update(assessmentTime=TIME, allowedContextDigests=[digest(row["context"])],
                             policyRefs=[self.add("policy")], methods=[base["method"]])
        for role in run["roles"]:
            run["roles"][role] = {
                "principalId": f"synthetic-{role}",
                "authorityRef": self.add("authority-" + role),
                "capabilityRefs": [self.add("capability-" + role)],
            }
        catalog = {
            "kind": "definitions", "schemaVersion": VERSION, "subjectRef": subject,
            "groups": [{"id": base["group"], "title": "Synthetic publication group"}],
            "criteriaSources": [{"id": "E01", "version": "v2.7.1", "status": "Approved",
                                 "reference": criterion}],
            "fixtures": [{"id": fixtures[0]["id"], "description": "Synthetic",
                          "state": "definition-only", "pinRequired": "Synthetic fixture"}],
            "inventory": copy.deepcopy(run["inventory"]), "rows": [copy.deepcopy(base)],
            "lineage": [], "limitations": ["Synthetic inspection contract test"],
        }
        self.catalog = canonical(catalog)
        run["schemaRef"] = self.add("schema", framework("ledger.schema.json"))
        run["definitionRef"] = self.add("catalog", self.catalog)
        self.freeze()
        self.baseline = self.add("baseline", canonical(run))
        self.history = [{"runId": run["runId"], "scopeRevision": 1,
                         "workingHead": None, "finalizedHead": None}]
        self.proof(self.baseline, {"snapshot", "history"})

    def add(self, name, data=None, kind="artifact"):
        if data is None:
            data = ("synthetic " + name + "\n").encode()
        ref = artifact(name, data, kind)
        filename = name + ".data"
        if (self.root / filename).is_file() and (self.root / filename).read_bytes() != data:
            filename = name + "-" + ref["sha256"][:16] + ".data"
        (self.root / filename).write_bytes(data)
        self.entries[identity(ref)] = {"identity": ref, "relativePath": filename, "proofRefs": []}
        return ref

    def proof(self, ref, checks, binding=None, principal="synthetic-owner"):
        key = identity(ref)
        binding = self.run["scopeDigest"] if binding is None else binding
        proof = "p" + str(len(self.receipts))
        self.entries[key]["proofRefs"].append(proof)
        self.receipts.append({
            "id": proof, "verifier": "synthetic-verifier", "principal": principal, "time": TIME,
            "identityDigest": key, "byteDigest": ref["sha256"], "checks": sorted(set(checks) | {"immutable"}),
            "binding": binding,
        })

    def attest(self, decision, target, target_digest, covered, role):
        run = self.run
        facts = only(run, "runId scopeRevision revision scopeDigest planRef schemaRef definitionRef")
        facts.update(factsVersion=VERSION, decision=decision, targetType=target, targetDigest=target_digest,
                     coveredIds=list(covered), role=role, actorId=run["roles"][role]["principalId"],
                     decidedAt=TIME, subjectRef=run["pins"]["subjectRef"], evidenceRefs=[],
                     statement="Synthetic test of decision bindings.")
        ref = self.add(decision, canonical(facts), kind="attestation")
        self.proof(ref, {"authority", "independence", decision}, digest(facts), facts["actorId"])
        return ref

    def freeze(self):
        run = self.run
        facts = without(freeze_payload(run), "planRef")
        facts["factsVersion"] = VERSION
        run["planRef"] = self.add("plan", markdown("plan", facts))
        run["scopeDigest"] = projection("freeze-v1", freeze_payload(run))
        covered = [run["runId"]]
        covered.extend(item["inventoryId"] for item in run["exclusions"])
        for row in run["rows"]:
            if row["overrides"]:
                covered.append(row["definition"]["id"])
            if row["disposition"] == "N/A":
                covered.append(row["id"])
        run["approvalRef"] = self.attest("freeze", "freeze-v1", run["scopeDigest"], covered, "approver")
        self.proof(run["schemaRef"], {"provenance"})
        self.proof(run["definitionRef"], {"provenance"})
        self.proof(run["planRef"], {"narrative", "approved-plan", "inventory-reconciliation"})
        self.proof(run["pins"]["subjectRef"], {"provenance", "actual-subject", "subject-inventory"})
        self.proof(run["pins"]["criteriaRefs"][0], {"provenance", "criterion-status"})
        self.proof(run["policy"]["policyRefs"][0], {"approved-policy"})
        self.proof(run["fixturePins"][0]["reference"], {"provenance", "actual-fixture"})
        for role, info in run["roles"].items():
            self.proof(info["authorityRef"], {"authority", role}, principal=info["principalId"])
            self.proof(info["capabilityRefs"][0], {"capability"}, principal=info["principalId"])

    def execute(self, *, failed=False):
        run = self.run
        run["frozenRef"] = self.baseline
        self.history[0]["workingHead"] = self.baseline
        row = run["rows"][0]
        criterion = run["pins"]["criteriaRefs"][0]
        evidence = {
            "id": "E1", "reference": self.add("evidence"), "classification": "restricted",
            "sanitization": "Synthetic", "retention": "Synthetic",
            "trace": {"rowId": row["id"], "attemptId": "A1", "criterionRef": criterion,
                      "fixtureIds": row["fixtureVariant"]["fixtureIds"]},
        }
        self.proof(evidence["reference"],
                   {"integrity", "access", "retention", "sanitization", "relevance", "actual-execution"},
                   digest([row["id"], "A1", evidence]))
        issues = [self.add("issue")] if failed else []
        for issue in issues:
            self.proof(issue, {"finding-trace"})
        result = {
            "expected": row["definition"]["criterion"]["expectation"], "actual": "Synthetic",
            "measurement": "Synthetic", "grade": "Measured", "reproduction": "Synthetic",
            "evidence": [evidence], "findingIds": ["F1"] if failed else [], "issueRefs": issues,
        }
        outcome = "Fail" if failed else "Pass"
        row.update(disposition=outcome, currentAttemptId="A1", attempts=[{
            "id": "A1", "kind": "execution", "recordedAt": TIME, "outcome": outcome,
            "execution": {"subjectRef": run["pins"]["subjectRef"], "executorId": "synthetic-inspector",
                          "fixturePins": run["fixturePins"], "timestamp": TIME, "tool": "synthetic",
                          "toolVersion": "1"},
            "result": result,
        }])

    def finalize(self, recommendation="Proceed", findings=None, rationale="Synthetic only",
                 assurance="Sufficient", gaps=None):
        from inspection_core import candidate_digest, ledger_digest, result_digest

        run = self.run
        gaps = list(gaps or [])
        run["state"] = "finalized"
        final = {"assurance": assurance, "rationale": rationale,
                 "qualifiedGapRowIds": [gap["rowId"] for gap in gaps],
                 "qualifiedGaps": gaps, "decidedAt": TIME}
        run["finalization"] = final
        run["resultContentDigest"] = result_digest(run)
        report = only(run, "runId scopeRevision revision scopeDigest resultContentDigest")
        report.update(factsVersion=VERSION, assessmentTime=TIME, assurance=final["assurance"],
                      assuranceRationale=final["rationale"],
                      qualifiedGapRowIds=final["qualifiedGapRowIds"],
                      qualifiedGaps=final["qualifiedGaps"],
                      releaseRecommendation=recommendation, findings=findings or [],
                      limitations=["Synthetic test only"])
        run["reportRef"] = self.add("report", markdown("report", report))
        run["candidateDigest"] = candidate_digest(run)
        approved = [run["runId"], *final["qualifiedGapRowIds"]]
        self.proof(run["reportRef"], {"narrative", "ten-sections", "finding-trace"}, run["candidateDigest"])
        for decision, field, role in (("candidate-review", "reviewerRef", "reviewer"),
                                      ("candidate-approval", "approverRef", "approver")):
            final[field] = self.attest(decision, "candidate-v1", run["candidateDigest"], approved, role)
        final["ledgerDigest"] = ledger_digest(run)

    def write(self, mode="freeze"):
        from types import SimpleNamespace

        paths = {name: self.root / name for name in ("schema", "catalog", "ledger", "resolver", "trust")}
        trust = canonical({"process": "synthetic-process", "verifiers": [{
            "id": "synthetic-verifier", "method": "synthetic-test", "from": TIME, "until": TIME,
        }], "receipts": self.receipts, "history": self.history})
        payloads = {"schema": framework("ledger.schema.json"), "catalog": self.catalog,
                    "ledger": canonical(self.run), "resolver": canonical({"entries": list(self.entries.values())}),
                    "trust": trust}
        for name, path in paths.items():
            path.write_bytes(payloads[name])
        return SimpleNamespace(**paths, mode=mode, root=self.root, trust_sha256=sha(trust))
