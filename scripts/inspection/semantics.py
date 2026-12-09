"""Cross-record validation for the pinned inspection contract."""

from collections import defaultdict
from datetime import date

from inspection_core import (
    CATALOG_SHA, SAFE_ID, URL, VERSION, Failure, candidate_digest, decision_digest, digest,
    freeze_payload, instant, ledger_digest, marked_facts, only, projection, result_digest,
    sha, strict_json, time_key, without,
)
from local_trust import identity, references, safe_reference


def effective(row, field):
    return next((entry["effective"] for entry in row["overrides"] if entry["field"] == field),
                row["definition"][field])


def by_id(diagnostics, items, key, pointer):
    result = {item[key]: item for item in items}
    diagnostics.require(len(result) == len(items), "IDENTITY", pointer)
    return result


def same_set(left, right):
    return len(left) == len(set(left)) and len(right) == len(set(right)) and set(left) == set(right)


def public_fields(value, diagnostics):
    stack = [(value, "")]
    while stack:
        item, pointer = stack.pop()
        if isinstance(item, str):
            if URL.search(item) and pointer not in ("/pins/build/url",):
                diagnostics.add("RENDER", pointer)
        elif isinstance(item, list):
            stack.extend((entry, f"{pointer}/{i}") for i, entry in enumerate(item))
        elif isinstance(item, dict):
            if item.get("classification") == "restricted" and "reference" in item:
                diagnostics.require(bool(SAFE_ID.fullmatch(item["id"])), "EVIDENCE",
                                    pointer + "/id")
                continue
            for field, entry in item.items():
                if field not in {"url", "issueRefs", "label", "namespace", "objectId", "revision"}:
                    stack.append((entry, f"{pointer}/{field}"))


class Inspection:
    def __init__(self, diagnostics, contract, resolver, run, catalog, schema_sha, catalog_sha):
        self.d = diagnostics
        self.contract = contract
        self.resolver = resolver
        self.run = run
        self.catalog = catalog
        self.schema_sha = schema_sha
        self.catalog_sha = catalog_sha
        self.rows = by_id(self.d, run["rows"], "id", "/rows")
        self.inventory = by_id(self.d, run["inventory"], "id", "/inventory")
        self.fixtures = by_id(self.d, run["fixturePins"], "id", "/fixturePins")
        self.scope_digest = projection("freeze-v1", freeze_payload(run))
        self.report = None
        self.graph = {}
        self.allowed_contexts = set(run["policy"]["allowedContextDigests"])
        self.methods = set(run["policy"]["methods"])

    def need(self, condition, rule, pointer="", code=2):
        return self.d.require(condition, rule, pointer, code)

    def material(self, ref, pointer, *, checks=(), binding=None, principal=None, decided_at=None):
        try:
            if not checks:
                return self.resolver.material(ref)
            return self.resolver.verify(ref, checks, binding or self.scope_digest,
                                        principal=principal, decided_at=decided_at)
        except Failure as error:
            self.d.failure(error, pointer)
            return None

    def facts(self, ref, pointer, schema, *, marker=None, checks=(), binding=None):
        raw = self.material(ref, pointer)
        if raw is None:
            return None
        try:
            value = marked_facts(raw, marker) if marker else strict_json(raw)
            if not self.need(self.contract.check(value, schema), "SCHEMA", pointer):
                return None
            self.record_links(ref["sha256"], value)
            if checks:
                self.material(ref, pointer, checks=checks, binding=binding)
            return value
        except Failure as error:
            self.d.failure(error, pointer)
            return None

    def verify(self):
        run = self.run
        states = {"draft": "draft", "freeze": "frozen", "finalized": "finalized"}
        self.need(run["state"] == states[self.d.mode], "SCOPE", "/state")
        self.need(run["catalogFormatVersion"] == self.catalog["schemaVersion"],
                  "VERSION", "/catalogFormatVersion")
        self.check_catalog()
        for ref in references(run):
            try:
                safe_reference(ref)
            except Failure as error:
                self.d.failure(error)
        public_fields(run, self.d)

        if not run["exampleOnly"]:
            self.need(run["schemaRef"]["sha256"] == self.schema_sha, "IDENTITY", "/schemaRef")
            self.need(run["definitionRef"]["sha256"] == self.catalog_sha, "IDENTITY", "/definitionRef")
        if run["state"] == "draft":
            return
        self.need(run["scopeDigest"] == self.scope_digest, "DIGEST", "/scopeDigest")
        self.check_plan()
        self.check_attempts()
        from history import verify_history

        verify_history(self)
        if run["state"] == "finalized":
            self.check_report()
        self.check_cycles()

    def record_links(self, file_digest, value):
        self.graph[file_digest] = {ref["sha256"] for ref in references(value) if "sha256" in ref}

    def check_cycles(self):
        inbound = dict.fromkeys(self.graph, 0)
        for targets in self.graph.values():
            for target in targets & self.graph.keys():
                inbound[target] += 1
        roots = [key for key, count in inbound.items() if count == 0]
        processed = 0
        while roots:
            key = roots.pop()
            processed += 1
            for target in self.graph[key] & self.graph.keys():
                inbound[target] -= 1
                if not inbound[target]:
                    roots.append(target)
        self.need(processed == len(self.graph), "HISTORY")

    def check_catalog(self):
        run, catalog = self.run, self.catalog
        groups = by_id(self.d, catalog["groups"], "id", "/definitionRef")
        definitions = by_id(self.d, catalog["rows"], "id", "/definitionRef")
        sources = by_id(self.d, catalog["criteriaSources"], "id", "/definitionRef")
        inventory = by_id(self.d, catalog["inventory"], "id", "/definitionRef")
        fixtures = by_id(self.d, catalog["fixtures"], "id", "/definitionRef")
        historical = catalog["schemaVersion"] == "0.1.0-pilot"
        if historical:
            self.need(self.catalog_sha == CATALOG_SHA, "IDENTITY", "/definitionRef")
        else:
            self.check_lineage(definitions)
            if run["state"] != "draft":
                self.need(catalog["subjectRef"] == run["pins"]["subjectRef"],
                          "IDENTITY", "/definitionRef")
        for definition in definitions.values():
            self.need(definition["group"] in groups
                      and set(definition["inventory"]) <= inventory.keys()
                      and set(definition["fixtureIds"]) <= fixtures.keys(), "IDENTITY", "/definitionRef")

        contexts = set()
        backlinks = defaultdict(set)
        for i, row in enumerate(run["rows"]):
            pointer = f"/rows/{i}"
            base = row["definition"]
            self.need(definitions.get(base["id"]) == base, "SCOPE", pointer + "/definition")
            self.need(base["lifecycle"] == "active", "SCOPE", pointer + "/definition")
            ids = row["fixtureVariant"]["fixtureIds"]
            self.need(len(ids) == len(set(ids)), "IDENTITY", pointer + "/fixtureVariant")
            pins = [self.fixtures[item] for item in sorted(set(ids)) if item in self.fixtures]
            context = digest([base["id"], row["context"], row["fixtureVariant"]["id"], pins])
            self.need(context not in contexts, "IDENTITY", pointer + "/context")
            contexts.add(context)
            for item in base["inventory"]:
                backlinks[item].add(row["id"])
                self.need(item in self.inventory and self.inventory[item]["scope"] == "in",
                          "SCOPE", pointer + "/definition/inventory")
            seen = set()
            for override in row["overrides"]:
                field = override["field"]
                self.need(field not in seen and override["original"] == base[field]
                          and override["effective"] != base[field], "SCOPE", pointer + "/overrides")
                if field == "requiresBuild":
                    self.need(override["effective"] or not base["requiresBuild"],
                              "SCOPE", pointer + "/overrides")
                seen.add(field)
            if run["state"] != "draft":
                self.need(bool(ids) and len(pins) == len(ids) and set(base["fixtureIds"]) <= set(ids)
                          and all(pin["variant"] == row["fixtureVariant"]["id"] for pin in pins),
                          "SCOPE", pointer + "/fixtureVariant")
                self.need(digest(row["context"]) in self.allowed_contexts, "SCOPE", pointer + "/context")
                self.need(base["method"] in self.methods, "SCOPE", pointer + "/definition/method")
                self.need(not any(isinstance(value, str) and value.strip().lower() in {
                    "tbd", "unassigned", "placeholder", "illustrative-only",
                } for value in row["context"].values()), "SCOPE", pointer + "/context")
                if base["contextKind"] == "ui" or effective(row, "requiresBuild"):
                    self.need("build" in run["pins"], "IDENTITY", "/pins")
                self.check_criterion(base["criterion"], sources, pointer + "/definition/criterion")

        for i, item in enumerate(run["inventory"]):
            links = item["rowIds"]
            self.need(same_set(links, backlinks[item["id"]]) and bool(links) == (item["scope"] == "in"),
                      "SCOPE", f"/inventory/{i}/rowIds")
        exclusions = by_id(self.d, run["exclusions"], "inventoryId", "/exclusions")
        self.need(set(exclusions) == {key for key, item in self.inventory.items() if item["scope"] != "in"},
                  "SCOPE", "/exclusions")
        for i, exclusion in enumerate(run["exclusions"]):
            self.need(set(exclusion["alternativeChecks"]) <= self.rows.keys(), "SCOPE",
                      f"/exclusions/{i}/alternativeChecks")

    def check_lineage(self, definitions):
        lineage = by_id(self.d, self.catalog["lineage"], "retiredId", "/definitionRef")
        retired = {key for key, item in definitions.items() if item["lifecycle"] == "retired"}
        self.need(set(lineage) == retired, "SCOPE", "/definitionRef")
        parents = defaultdict(list)
        unprocessed = set(definitions)
        remaining = {}
        for key, entry in lineage.items():
            successors = entry["successorIds"]
            self.need(len(set(successors)) == len(successors) and set(successors) <= definitions.keys(),
                      "SCOPE", "/definitionRef")
            remaining[key] = len(successors)
            for child in successors:
                parents[child].append(key)
        leaves = [key for key, row in definitions.items() if row["lifecycle"] == "active"]
        while leaves:
            child = leaves.pop()
            unprocessed.discard(child)
            for parent in parents[child]:
                remaining[parent] -= 1
                if remaining[parent] == 0:
                    leaves.append(parent)
        self.need(not (retired & unprocessed), "SCOPE", "/definitionRef")

    def check_criterion(self, criterion, sources, pointer):
        refs = self.run["pins"]["criteriaRefs"]
        source = sources.get(criterion["source"])
        matches = [ref for ref in refs if ref["revision"] == criterion["ref"]]
        if source and "reference" in source:
            matches = [ref for ref in matches if ref == source["reference"]]
        elif source:
            matches = [ref for ref in matches if ref.get("path") == source.get("path")]
        if criterion["kind"] == "normative":
            self.need(source and source["status"] == "Approved"
                      and source["version"] == criterion["version"], "SCOPE", pointer)
        elif criterion["kind"] == "subject-local" and not source:
            matches = [ref for ref in matches if ref.get("path") == criterion["source"]]
        self.need(len(matches) == 1, "IDENTITY", pointer)

    def check_plan(self):
        run = self.run
        plan = self.facts(run["planRef"], "/planRef", "v2PlanFacts", marker="plan",
                          checks={"narrative", "approved-plan", "inventory-reconciliation"})
        if plan is not None:
            self.need(without(plan, "factsVersion") == without(freeze_payload(run), "planRef"),
                      "SCOPE", "/planRef")
        roles = run["roles"]
        principals = {role["principalId"] for role in roles.values()}
        self.need(roles["inspector"]["principalId"] not in {
            roles["reviewer"]["principalId"], roles["approver"]["principalId"],
        } and not any(name.lower() in {"unassigned", "tbd", "placeholder"} for name in principals),
                  "AUTHORITY", "/roles")
        for role, entry in roles.items():
            self.material(entry["authorityRef"], "/roles/" + role, checks={"authority", role},
                          principal=entry["principalId"])
            for ref in entry["capabilityRefs"]:
                self.material(ref, "/roles/" + role, checks={"capability"}, principal=entry["principalId"])
        for field in ("schemaRef", "definitionRef"):
            self.material(run[field], "/" + field, checks={"provenance"})
        self.material(run["pins"]["subjectRef"], "/pins/subjectRef", checks={"provenance", "actual-subject"})
        for ref in run["pins"]["criteriaRefs"]:
            self.material(ref, "/pins/criteriaRefs", checks={"provenance", "criterion-status"})
        for ref in run["policy"]["policyRefs"]:
            self.material(ref, "/policy/policyRefs", checks={"approved-policy"})
        self.need(bool(self.fixtures), "SCOPE", "/fixturePins")
        for fixture in self.fixtures.values():
            self.material(fixture["reference"], "/fixturePins", checks={"provenance", "actual-fixture"})
        for item in self.inventory.values():
            self.material(item["reference"], "/inventory", checks={"provenance", "subject-inventory"})
        self.check_subject_tree()
        build = run["pins"].get("build")
        if build:
            self.check_build(build)
        for ref in references(freeze_payload(run)):
            self.need(ref.get("sha256") != "0" * 64
                      and ref["revision"] != "illustrative-only", "IDENTITY")
        covered = {run["runId"]}
        covered.update(item["inventoryId"] for item in run["exclusions"])
        for row in run["rows"]:
            if row["overrides"]:
                covered.add(row["definition"]["id"])
            if row["disposition"] == "N/A":
                covered.add(row["id"])
        self.attest(run["approvalRef"], "/approvalRef", "freeze", "freeze-v1",
                    self.scope_digest, covered, "approver", prior=True)

    def check_subject_tree(self):
        subject = self.run["pins"]["subjectRef"]
        if subject["kind"] != "git-commit":
            return
        paths = set()
        for item in self.inventory.values():
            ref = item["reference"]
            valid = (ref["kind"] == "git-file" and ref["namespace"] == subject["namespace"]
                     and ref["commit"] == subject["commit"])
            if self.need(valid, "IDENTITY", "/inventory"):
                paths.add(ref["path"])
        try:
            actual = self.resolver.subject_paths(subject)
        except Failure as error:
            self.d.failure(error, "/pins/subjectRef")
            return
        self.need(paths <= actual and (self.run["scopeMode"] != "comprehensive" or paths == actual),
                  "SCOPE", "/inventory")

    def check_build(self, build):
        subject = self.run["pins"]["subjectRef"]
        self.need(build["sourceRef"] == subject and build["buildSha"] == subject.get("commit"),
                  "IDENTITY", "/pins/build")
        url = build["url"]
        from urllib.parse import urlsplit

        try:
            parts = urlsplit(url)
            self.need(parts.scheme == "https" and bool(parts.hostname) and not (
                parts.username or parts.password or parts.query or parts.fragment
            ), "IDENTITY", "/pins/build/url")
        except ValueError:
            self.d.add("IDENTITY", "/pins/build/url")
        raw = self.material(build["manifestRef"], "/pins/build/manifestRef",
                            checks={"provenance", "build-parity"})
        if raw is not None:
            try:
                manifest = strict_json(raw)
                self.need(isinstance(manifest, dict) and manifest.get("sha") == build["buildSha"],
                          "IDENTITY", "/pins/build/manifestRef")
            except Failure as error:
                self.d.failure(error, "/pins/build/manifestRef")

    def attest(self, ref, pointer, decision, target, target_digest, covered, role,
               *, content=None, prior=False):
        facts = self.facts(ref, pointer, "v2AttestationFacts")
        if facts is None:
            return None
        run = self.run
        entries = facts["coveredIds"]
        revision = facts["revision"]
        expected_revision = 1 <= revision <= run["revision"] if prior else revision == run["revision"]
        if content is not None:
            target_digest = decision_digest(run, decision, entries, content, revision)
        actual_role = facts["role"]
        valid = (expected_revision and facts["decision"] == decision and facts["targetType"] == target
                 and facts["targetDigest"] == target_digest and same_set(entries, covered)
                 and facts["runId"] == run["runId"] and facts["scopeRevision"] == run["scopeRevision"]
                 and facts["scopeDigest"] == self.scope_digest and (role is None or actual_role == role)
                 and facts["actorId"] == run["roles"][actual_role]["principalId"]
                 and facts["subjectRef"] == run["pins"]["subjectRef"]
                 and all(facts[key] == run[key] for key in ("planRef", "schemaRef", "definitionRef")))
        self.need(valid, "AUTHORITY", pointer)
        self.material(ref, pointer, checks={"authority", "independence", decision},
                      binding=digest(facts), principal=facts["actorId"], decided_at=facts["decidedAt"])
        for proof in facts["evidenceRefs"]:
            if identity(proof) == identity(ref):
                self.d.add("HISTORY", pointer)
            else:
                self.material(proof, pointer, checks={"decision-evidence"}, binding=digest(facts))
        return facts

    def check_attempts(self):
        seen = set()
        evidence = {}
        for i, row in enumerate(self.run["rows"]):
            base = f"/rows/{i}"
            attempts = row["attempts"]
            ids = by_id(self.d, attempts, "id", base + "/attempts")
            disposition = row["disposition"]
            self.need((disposition == "N/A") == (row["applicability"]["status"] != "applicable"),
                      "SCOPE", base + "/applicability")
            selected = ids.get(row.get("currentAttemptId"))
            if disposition in ("Pending", "N/A"):
                self.need(not attempts and selected is None, "ATTEMPT", base)
            else:
                self.need(selected and selected["outcome"] == disposition, "ATTEMPT",
                          base + "/currentAttemptId")
            if selected is not None and selected is not attempts[-1]:
                ref = row.get("selectionReviewRef")
                if self.need(ref, "AUTHORITY", base + "/selectionReviewRef", 3):
                    self.attest(ref, base + "/selectionReviewRef", "attempt-selection", "decision-v1",
                                None, {row["id"], selected["id"]}, "reviewer",
                                content={"rowId": row["id"], "currentAttemptId": selected["id"],
                                         "attempts": [without(a, "reviewRef") for a in attempts]},
                                prior=True)
            earlier = set()
            previous = None
            for j, attempt in enumerate(attempts):
                pointer = f"{base}/attempts/{j}"
                key = attempt["id"]
                self.need(key not in seen, "IDENTITY", pointer + "/id")
                seen.add(key)
                time = time_key(attempt["recordedAt"])
                self.need(previous is None or previous <= time, "ATTEMPT", pointer + "/recordedAt")
                previous = time
                if "supersedes" in attempt:
                    self.need(attempt["supersedes"] in earlier, "ATTEMPT", pointer + "/supersedes")
                    self.attest(attempt["reviewRef"], pointer + "/reviewRef", "attempt-correction",
                                "decision-v1", None, {row["id"], key}, "reviewer",
                                content={"rowId": row["id"], "attempt": without(attempt, "reviewRef")},
                                prior=True)
                earlier.add(key)
                if attempt["kind"] == "execution":
                    self.check_execution(row, attempt, pointer, evidence)

    def check_execution(self, row, attempt, pointer, evidence):
        execution, result = attempt["execution"], attempt["result"]
        run = self.run
        required = row["fixtureVariant"]["fixtureIds"]
        pins = execution["fixturePins"]
        self.need(same_set([p["id"] for p in pins], required)
                  and all(self.fixtures.get(p["id"]) == p for p in pins), "IDENTITY", pointer + "/execution")
        self.need(execution["subjectRef"] == run["pins"]["subjectRef"]
                  and execution["executorId"] == run["roles"]["inspector"]["principalId"]
                  and time_key(execution["timestamp"]) <= time_key(attempt["recordedAt"]),
                  "IDENTITY", pointer + "/execution")
        if effective(row, "requiresBuild") or row["definition"]["contextKind"] == "ui" or "build" in execution:
            self.need(execution.get("build") == run["pins"].get("build"), "IDENTITY", pointer + "/execution")
        criterion = row["definition"]["criterion"]
        self.need(result["expected"] == criterion["expectation"], "ATTEMPT", pointer + "/result")
        self.need(attempt["outcome"] != "Fail" or bool(result["findingIds"]), "REPORT", pointer + "/result")
        for item in result["evidence"]:
            trace = item["trace"]
            ref = item["reference"]
            expected = (trace["rowId"] == row["id"] and trace["attemptId"] == attempt["id"]
                        and same_set(trace["fixtureIds"], required)
                        and trace["criterionRef"] in run["pins"]["criteriaRefs"]
                        and trace["criterionRef"]["revision"] == criterion["ref"])
            self.need(expected, "EVIDENCE", pointer + "/result/evidence")
            identity_digest = identity(ref)
            old = evidence.setdefault(item["id"], identity_digest)
            self.need(old == identity_digest, "EVIDENCE", pointer + "/result/evidence")
            binding = digest([row["id"], attempt["id"], item])
            self.material(ref, pointer + "/result/evidence",
                          checks={"integrity", "access", "retention", "sanitization", "relevance",
                                  "actual-execution"}, binding=binding)
        for ref in result["issueRefs"]:
            self.material(ref, pointer + "/result/issueRefs", checks={"finding-trace"})

    def check_report(self):
        run = self.run
        final = run["finalization"]
        result = result_digest(run)
        candidate = candidate_digest(run)
        self.need(result == run["resultContentDigest"], "DIGEST", "/resultContentDigest")
        self.need(candidate == run["candidateDigest"], "DIGEST", "/candidateDigest")
        self.need(ledger_digest(run) == final["ledgerDigest"], "DIGEST", "/finalization/ledgerDigest")
        gaps = final["qualifiedGapRowIds"]
        approved = {run["runId"], *gaps}
        for field, decision, role in (("reviewerRef", "candidate-review", "reviewer"),
                                      ("approverRef", "candidate-approval", "approver")):
            facts = self.attest(final[field], "/finalization/" + field, decision, "candidate-v1",
                                candidate, approved, role)
            if facts:
                self.need(time_key(facts["decidedAt"]) <= time_key(final["decidedAt"]), "AUTHORITY",
                          "/finalization/decidedAt")

        report = self.facts(run["reportRef"], "/reportRef", "v2ReportFacts", marker="report",
                            checks={"narrative", "ten-sections", "finding-trace"}, binding=candidate)
        if not report:
            return
        self.report = report
        self.need(all(report[key] == run[key] for key in (
            "runId", "scopeRevision", "revision", "scopeDigest", "resultContentDigest"
        )) and report["assessmentTime"] == run["policy"]["assessmentTime"]
            and report["assuranceRationale"] == final["rationale"]
            and all(report[key] == final[key] for key in ("assurance", "qualifiedGapRowIds", "qualifiedGaps")),
            "REPORT", "/reportRef")
        self.check_assurance(final)
        self.check_findings(report)

    def check_assurance(self, final):
        gaps = {row["id"] for row in self.rows.values() if row["disposition"] in ("Pending", "Blocked")}
        qualified = all(not effective(self.rows[key], "mandatory")
                        and self.rows[key]["definition"]["criticality"] != "high" for key in gaps)
        proposal = final["assurance"]
        if proposal == "Sufficient":
            self.need(not gaps, "REPORT", "/finalization/assurance")
        if proposal == "Qualified":
            self.need(bool(gaps) and qualified and same_set(final["qualifiedGapRowIds"], gaps)
                      and same_set([entry["rowId"] for entry in final["qualifiedGaps"]], gaps),
                      "REPORT", "/finalization/qualifiedGaps")
        else:
            self.need(not final["qualifiedGapRowIds"] and not final["qualifiedGaps"],
                      "REPORT", "/finalization/qualifiedGaps")

    def check_findings(self, report):
        findings = by_id(self.d, report["findings"], "id", "/reportRef")
        grade = defaultdict(set)
        for row in self.rows.values():
            for attempt in row["attempts"]:
                if attempt["kind"] == "execution":
                    for key in attempt["result"]["findingIds"]:
                        self.need(key in findings and row["id"] in findings[key]["rowIds"],
                                  "REPORT", "/reportRef")
                        grade[key].add(attempt["result"]["grade"])
        assessment = instant(report["assessmentTime"]).date()
        blocked = conditional = False
        for key, finding in findings.items():
            self.need(set(finding["rowIds"]) <= self.rows.keys(), "REPORT", "/reportRef")
            blocking = finding["priority"] == "Blocking"
            self.need(not blocking or "Measured" in grade[key], "REPORT", "/reportRef")
            closed = finding["status"] == "Closed"
            open_finding = finding["status"] == "Open"
            unwaived = not closed and finding["status"] != "Waived"
            overdue = False
            if finding["dueDate"]:
                try:
                    overdue = date.fromisoformat(finding["dueDate"]) < assessment
                except ValueError:
                    self.d.add("REPORT", "/reportRef")
            blocked |= ((not closed and blocking) or (open_finding and finding["severity"] == "Critical")
                        or (unwaived and (finding["newShallBreach"]
                                         or finding["severity"] == "Major" and overdue)))
            conditional |= not closed or finding["awaitingProtectedAuthorization"]
            needed = {"Closed": "finding-closure", "Waived": "waiver",
                      "Accepted Risk": "accepted-risk"}.get(finding["status"])
            verified = set()
            for ref in finding["decisionRefs"]:
                facts = self.facts(ref, "/reportRef", "v2AttestationFacts")
                if facts is not None:
                    decision = facts["decision"]
                    role = "reviewer" if decision == "finding-closure" else "approver"
                    self.need(decision in {needed, "protected-authorization"}, "REPORT", "/reportRef")
                    self.attest(ref, "/reportRef", decision, "decision-v1", None, {key}, role,
                                content=without(finding, "decisionRefs"), prior=True)
                    verified.add(decision)
            if needed is not None:
                self.need(needed in verified, "AUTHORITY", "/reportRef", 3)
            for ref in finding["evidenceRefs"]:
                self.material(ref, "/reportRef", checks={"finding-trace", "access", "retention"})
        recommendation = "Blocked" if blocked else "Proceed with conditions" if conditional else "Proceed"
        self.need(report["releaseRecommendation"] == recommendation, "REPORT", "/reportRef")
