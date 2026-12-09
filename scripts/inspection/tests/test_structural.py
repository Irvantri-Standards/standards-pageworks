import copy
import unittest

from fixtures import HASH, TIME, artifact, example, framework
from inspection_core import Contract, runtime, marked_facts


def attestation(name="decision"):
    return artifact(name, kind="attestation")


BUILD = {"sourceRef": artifact("subject"), "manifestRef": artifact("manifest"),
         "buildSha": "b" * 40, "url": "https://example.invalid/synthetic"}
FIXTURE = {"id": "synthetic-corpus", "variant": "v1", "reference": artifact("corpus")}


def frozen(publication=False):
    run = example("publication" if publication else "pageworks")
    run.update(state="frozen", exampleOnly=False, scopeDigest=HASH, approvalRef=attestation(),
               fixturePins=[copy.deepcopy(FIXTURE)])
    if not publication:
        run["pins"]["build"] = copy.deepcopy(BUILD)
    return run


def executed(outcome="Pass"):
    run = frozen()
    index = next(i for i, row in enumerate(run["rows"]) if row["definition"]["contextKind"] == "ui")
    row = run["rows"].pop(index)
    run["rows"].insert(0, row)
    run["frozenRef"] = artifact("baseline")
    execution = {"subjectRef": artifact("subject"), "executorId": "synthetic", "tool": "synthetic",
                 "toolVersion": "1", "timestamp": TIME, "fixturePins": [copy.deepcopy(FIXTURE)],
                 "build": copy.deepcopy(BUILD)}
    evidence = {"id": "E1", "reference": artifact("evidence"), "classification": "public-sanitized",
                "sanitization": "Synthetic", "retention": "Synthetic",
                "trace": {"rowId": row["id"], "attemptId": "A1", "criterionRef": artifact("criterion"),
                          "fixtureIds": [FIXTURE["id"]]}}
    result = {"expected": "Synthetic", "actual": "Synthetic", "measurement": "Synthetic",
              "grade": "Measured", "reproduction": "Synthetic", "evidence": [evidence],
              "findingIds": ["F1"] if outcome == "Fail" else [],
              "issueRefs": [artifact("issue")] if outcome == "Fail" else []}
    row.update(disposition=outcome, currentAttemptId="A1", attempts=[{
        "id": "A1", "kind": "execution", "recordedAt": TIME, "outcome": outcome,
        "execution": execution, "result": result,
    }])
    return run


def blocked():
    run = frozen()
    run["frozenRef"] = artifact("baseline")
    run["rows"][0].update(disposition="Blocked", currentAttemptId="B1", attempts=[{
        "id": "B1", "kind": "prerequisite", "recordedAt": TIME, "outcome": "Blocked",
        "blocker": {"ownerId": "synthetic", "prerequisite": "Synthetic", "retryCondition": "Synthetic"},
    }])
    return run


DELETE = object()


def mutate(base, path, value):
    copy_base = copy.deepcopy(base)
    parent = copy_base
    for step in path[:-1]:
        parent = parent[step]
    if value is DELETE:
        del parent[path[-1]]
    else:
        parent[path[-1]] = value
    return copy_base


class Structural(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()
        cls.contract = Contract(framework("ledger.schema.json"))

    def test_migrated_26_plus_4(self):
        ui, pub, passed, failed = frozen(), frozen(True), executed(), executed("Fail")
        missing_build = mutate(ui, ("pins", "build"), DELETE)
        false_flags = copy.deepcopy(missing_build)
        for row in false_flags["rows"]:
            row["definition"]["requiresBuild"] = False
        technical = copy.deepcopy(pub)
        technical["rows"][0]["definition"].update(contextKind="technical", requiresBuild=True)
        technical["rows"][0]["context"] = {"path": "synthetic", "symbol": "synthetic",
                                           "environment": "synthetic", "tool": "synthetic", "version": "1"}
        row = ("rows", 0)
        attempt = row + ("attempts", 0)
        evidence = attempt + ("result", "evidence", 0)
        commit = "b" * 40
        git = {"kind": "git-file", "namespace": "synthetic", "revision": commit, "commit": commit,
               "path": "synthetic.log", "sha256": HASH}
        git_evidence = mutate(passed, evidence + ("reference",), git)
        na = mutate(passed, row + ("disposition",), "N/A")
        na["rows"][0]["applicability"]["status"] = "not-applicable"
        predecessor = {"snapshotRef": artifact("previous"), "runId": pub["runId"], "revision": 1,
                       "ledgerDigest": HASH, "reason": "Synthetic", "changes": [
                           {"pointer": "/rows", "beforeDigest": HASH, "afterDigest": HASH,
                            "reason": "Synthetic"}]}
        vectors = [
            ("Pageworks", example("pageworks"), True), ("publication", example(), True),
            ("frozen UI", ui, True), ("UI no build", missing_build, False),
            ("UI false flags", false_flags, False),
            ("SHA no URL", mutate(ui, ("pins", "build", "url"), DELETE), False),
            ("technical build", technical, False), ("portable no build", pub, True),
            ("empty fixture pins", mutate(pub, ("fixturePins",), []), False),
            ("example freeze", mutate(ui, ("exampleOnly",), True), False),
            ("retired freeze", mutate(ui, row + ("definition", "lifecycle"), "retired"), False),
            ("Pass", passed, True), ("Fail", failed, True),
            ("unverified evidence", mutate(passed, evidence + ("reference", "sha256"), "unverified"), False),
            ("unavailable evidence", mutate(failed, evidence + ("classification",), "unavailable"), False),
            ("Git evidence", git_evidence, True),
            ("Git missing commit", mutate(git_evidence, evidence + ("reference", "commit"), DELETE), False),
            ("Pending with execution", mutate(passed, row + ("disposition",), "Pending"), False),
            ("Blocked with execution", mutate(passed, row + ("disposition",), "Blocked"), False),
            ("N/A with execution", na, False), ("prerequisite Blocked", blocked(), True),
            ("executed UI missing build", mutate(passed, attempt + ("execution", "build"), DELETE), False),
            ("execution blocker", mutate(passed, attempt + ("blocker",), {
                "ownerId": "synthetic", "prerequisite": "Synthetic", "retryCondition": "Synthetic"
            }), False),
            ("draft finalization", mutate(example(), ("finalization",), {}), False),
            ("finalized missing attestation", mutate(pub, ("state",), "finalized"), False),
            ("revision2 no predecessor", mutate(pub, ("revision",), 2), False),
            ("unrelated fixture", mutate(pub, ("fixturePins", 0, "id"), "unrelated"), True),
            ("different build", mutate(passed, attempt + ("execution", "build", "buildSha"), "c" * 40), True),
            ("impossible instant", mutate(passed, attempt + ("execution", "timestamp"),
                                          "2026-02-31T00:00:00Z"), False),
            ("revision1 predecessor", mutate(pub, ("correctionOf",), predecessor), False),
        ]
        self.assertEqual(len(vectors), 30)
        for name, data, expected in vectors:
            with self.subTest(name=name):
                self.assertEqual(self.contract.check(data), expected)

    def test_fr17702_mode_and_forbidden_fields(self):
        from inspection_core import strict_json

        self.assertTrue(self.contract.check(strict_json(framework("coverage-definitions.json"))))
        draft = example()
        self.assertTrue(self.contract.check(draft))
        proposal = copy.deepcopy(draft)
        proposal["exampleOnly"] = False
        proposal["rows"][0]["disposition"] = "N/A"
        proposal["rows"][0]["applicability"]["status"] = "not-applicable"
        self.assertTrue(self.contract.check(proposal))
        proposal["exampleOnly"] = True
        self.assertFalse(self.contract.check(proposal))
        for data in (executed(), executed("Fail"), blocked()):
            data["state"] = "draft"
            self.assertFalse(self.contract.check(data))
        for field, value in (("scopeDigest", HASH), ("approvalRef", attestation()),
                             ("frozenRef", artifact("baseline")), ("correctionOf", {})):
            self.assertFalse(self.contract.check(mutate(draft, (field,), value)))

    def test_fr17703_all_attestation_target_pairs(self):
        run = frozen(True)
        payload = {"factsVersion": "0.2.0-pilot", "runId": run["runId"], "scopeRevision": 1,
                   "revision": 1, "actorId": "synthetic", "role": "approver", "decidedAt": TIME,
                   "scopeDigest": HASH, "targetDigest": HASH, "coveredIds": [run["runId"]],
                   "subjectRef": artifact("subject"), "planRef": artifact("plan"), "schemaRef": artifact("schema"),
                   "definitionRef": artifact("catalog"), "evidenceRefs": [], "statement": "Synthetic."}
        targets = {
            "freeze-v1": ("freeze", "scope-change", "override", "exclusion", "applicability"),
            "decision-v1": ("attempt-selection", "attempt-correction", "finding-closure",
                            "waiver", "accepted-risk", "protected-authorization"),
            "candidate-v1": ("candidate-review", "candidate-approval", "report-review"),
        }
        for expected, decisions in targets.items():
            for decision in decisions:
                for target in (*targets, "result-v1"):
                    with self.subTest(decision=decision, target=target):
                        data = dict(payload, decision=decision, targetType=target)
                        self.assertEqual(self.contract.check(data, "v2AttestationFacts"), target == expected)

    def test_plan_facts(self):
        plan = marked_facts(framework("plan-template.md"), "plan")
        self.assertTrue(self.contract.check(plan, "v2PlanFacts"))
        self.assertFalse(self.contract.check(dict(plan, planRef=artifact("plan")), "v2PlanFacts"))
