import copy
import json
import os
import tempfile
import unittest
from pathlib import Path

from fixtures import framework
from inspection_core import Contract, Failure, canonical, marked_facts, runtime, sha, strict_json
from plan_draft import (
    DEFAULT_RATIONALE, apply_manifest_to_rows, apply_review, build_inventory, criteria_source_drift,
    default_context, fixture_variant, generate, main, manifest_summary, mechanical_overrides,
    missing_fixtures, named_limitation, propose_applicability, render_plan_markdown, run, arguments,
)

HEX40_A = "a" * 40
HEX40_B = "b" * 40
HEX40_C = "c" * 40


def row(row_id, *, fixture_ids=("fixture-a",), context_kind="technical",
        criterion_version="v1.0.0", criterion_ref=HEX40_A, lifecycle="active", source="SYN01"):
    return {
        "id": row_id, "group": "SYN", "inventory": [f"file:synthetic/{row_id}.ts"],
        "subject": f"Synthetic subject for {row_id}", "state": "Current synthetic state",
        "criterion": {
            "source": source, "version": criterion_version, "ref": criterion_ref, "clause": "1.1",
            "kind": "normative", "expectation": "Synthetic expectation.",
        },
        "method": "Manual synthetic review", "fixtureIds": list(fixture_ids), "contextKind": context_kind,
        "criticality": "normal", "trace": {"findingIds": [], "checkIds": []}, "lifecycle": lifecycle,
        "mandatory": False, "requiresBuild": False,
    }


def inventory_entry(entry_id, row_ids, path=None):
    return {
        "id": entry_id, "path": path or entry_id.split(":", 1)[1], "blob": HEX40_C, "group": "SYN",
        "protection": {"protected": False, "finalized": False, "changeRisk": "R1"},
        "scope": "in", "rationale": "Synthetic inventory entry.", "rowIds": list(row_ids),
    }


def synthetic_catalog():
    """A tiny catalog covering every mechanical case #189 asks for:
    clearly-applicable, clearly-not-applicable (limitations-named), ambiguous (same
    default as clearly-applicable, on purpose), missing-fixture, and criterion-source
    drift -- plus one retired row that must never reach the draft."""
    rows = [
        row("SYN-APPLICABLE", context_kind="technical"),
        row("SYN-NOT-APPLICABLE-LIMITATION", context_kind="ui"),
        row("SYN-AMBIGUOUS", context_kind="publication"),
        row("SYN-MISSING-FIXTURE", fixture_ids=["ghost-fixture"], context_kind="technical"),
        row("SYN-DRIFTED-SOURCE", criterion_version="v2.0.0", criterion_ref=HEX40_B, context_kind="technical"),
        row("SYN-RETIRED", lifecycle="retired", context_kind="technical"),
    ]
    inventory = [
        inventory_entry(f"file:synthetic/{r['id']}.ts", [r["id"]]) for r in rows
    ]
    return {
        "kind": "definitions", "schemaVersion": "0.1.0-pilot", "subject": "Synthetic test subject",
        "planningPins": {"pageworks": HEX40_A, "standardsDesign": HEX40_B, "inventoryObservedRef": HEX40_A},
        "groups": [{"id": "SYN", "title": "Synthetic group", "states": "n/a",
                   "criterionSeeds": "n/a", "evidence": "n/a"}],
        "criteriaSources": [{"id": "SYN01", "version": "v1.0.0", "status": "Approved",
                             "ref": HEX40_A, "path": "synthetic/SYN01.md"}],
        "fixtures": [{"id": "fixture-a", "description": "Synthetic fixture", "state": "definition-only",
                      "pinRequired": "Synthetic pin requirement."}],
        "inventory": inventory,
        "rows": rows,
        "dimensions": {},
        "limitations": [
            "General synthetic limitation with no row names in it.",
            "SYN-NOT-APPLICABLE-LIMITATION is explicitly covered elsewhere and out of scope for this pilot.",
        ],
    }


class PlanDraftUnits(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()
        cls.schema_bytes = framework("ledger.schema.json")

    def test_missing_fixtures_and_named_limitation(self):
        catalog = synthetic_catalog()
        by_id = {r["id"]: r for r in catalog["rows"]}
        self.assertEqual(missing_fixtures(by_id["SYN-MISSING-FIXTURE"], {"fixture-a"}), ["ghost-fixture"])
        self.assertEqual(missing_fixtures(by_id["SYN-APPLICABLE"], {"fixture-a"}), [])
        self.assertIsNone(named_limitation(by_id["SYN-APPLICABLE"], catalog["limitations"]))
        self.assertEqual(
            named_limitation(by_id["SYN-NOT-APPLICABLE-LIMITATION"], catalog["limitations"]),
            catalog["limitations"][1],
        )

    def test_propose_applicability_never_invents_not_applicable(self):
        catalog = synthetic_catalog()
        by_id = {r["id"]: r for r in catalog["rows"]}
        fixtures = {"fixture-a"}
        limitations = catalog["limitations"]

        for name in ("SYN-APPLICABLE", "SYN-AMBIGUOUS"):
            status, rationale, signal = propose_applicability(by_id[name], fixtures, limitations)
            self.assertEqual(status, "applicable")
            self.assertEqual(rationale, DEFAULT_RATIONALE)
            self.assertEqual(signal, "none")

        status, rationale, signal = propose_applicability(
            by_id["SYN-NOT-APPLICABLE-LIMITATION"], fixtures, limitations)
        self.assertEqual(status, "not-applicable")
        self.assertEqual(signal, "limitations-named")
        self.assertIn(catalog["limitations"][1], rationale)

        status, rationale, signal = propose_applicability(by_id["SYN-MISSING-FIXTURE"], fixtures, limitations)
        self.assertEqual(status, "not-applicable")
        self.assertEqual(signal, "missing-fixture")
        self.assertIn("ghost-fixture", rationale)

    def test_criteria_source_drift(self):
        catalog = synthetic_catalog()
        pins = {entry["id"]: entry for entry in catalog["criteriaSources"]}
        by_id = {r["id"]: r for r in catalog["rows"]}
        drift, detail = criteria_source_drift(by_id["SYN-APPLICABLE"], pins)
        self.assertFalse(drift)
        self.assertIsNone(detail)
        drift, detail = criteria_source_drift(by_id["SYN-DRIFTED-SOURCE"], pins)
        self.assertTrue(drift)
        self.assertIn("SYN01", detail)
        self.assertIn("v1.0.0", detail)
        drift, detail = criteria_source_drift(row("X", source="UNPINNED"), pins)
        self.assertTrue(drift)
        self.assertIn("UNPINNED", detail)

    def test_fixture_variant_mechanical_vs_sentinel(self):
        fixtures = {"fixture-a"}
        self.assertEqual(fixture_variant(row("A"), fixtures), {"id": "mechanical", "fixtureIds": ["fixture-a"]})
        self.assertEqual(fixture_variant(row("B", fixture_ids=[]), fixtures),
                         {"id": "illustrative", "fixtureIds": ["unresolved-corpus"]})
        self.assertEqual(fixture_variant(row("C", fixture_ids=["ghost"]), fixtures),
                         {"id": "illustrative", "fixtureIds": ["unresolved-corpus"]})

    def test_mechanical_overrides_passthrough_and_rejection(self):
        self.assertEqual(mechanical_overrides({"overrides": []}), [])
        self.assertEqual(mechanical_overrides({}), [])
        self.assertEqual(mechanical_overrides({"overrides": "not-a-list"}), [])
        valid = {"field": "mandatory", "original": False, "effective": True, "rationale": "Explicit."}
        self.assertEqual(mechanical_overrides({"overrides": [valid, {"field": "mandatory"}]}), [valid])

    def test_default_context_shapes_are_schema_valid(self):
        contract = Contract(self.schema_bytes)
        for kind in ("ui", "publication", "technical"):
            context = default_context(kind)
            definition = row("X", context_kind=kind)["id"]
            scope_row = {
                "id": "X:a", "definition": {**row("X", context_kind=kind)},
                "overrides": [], "context": context,
                "applicability": {"status": "applicable", "rationale": "Synthetic."},
                "fixtureVariant": {"id": "mechanical", "fixtureIds": ["fixture-a"]},
            }
            self.assertTrue(contract.check(scope_row, name="v2ScopeRow"), (kind, context))


class PlanDraftGenerate(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()
        cls.schema_bytes = framework("ledger.schema.json")

    def catalog_bytes(self):
        return canonical(synthetic_catalog())

    def test_generate_filters_retired_rows_and_is_structurally_complete(self):
        facts, manifest = generate(self.schema_bytes, self.catalog_bytes())
        ids = {row["id"] for row in facts["rows"]}
        self.assertEqual(ids, {
            "SYN-APPLICABLE:a", "SYN-NOT-APPLICABLE-LIMITATION:a", "SYN-AMBIGUOUS:a",
            "SYN-MISSING-FIXTURE:a", "SYN-DRIFTED-SOURCE:a",
        })
        self.assertEqual(len(manifest["rows"]), 5)
        contract = Contract(self.schema_bytes)
        self.assertTrue(contract.check(facts, name="v2PlanFacts"))
        for scope_row in facts["rows"]:
            self.assertTrue(contract.check(scope_row, name="v2ScopeRow"), scope_row)

    def test_generate_zero_invented_not_applicable(self):
        _, manifest = generate(self.schema_bytes, self.catalog_bytes())
        not_applicable = [entry for entry in manifest["rows"] if entry["proposedStatus"] == "not-applicable"]
        self.assertEqual({entry["definitionId"] for entry in not_applicable},
                         {"SYN-NOT-APPLICABLE-LIMITATION", "SYN-MISSING-FIXTURE"})
        for entry in not_applicable:
            self.assertIn(entry["signal"], ("missing-fixture", "limitations-named"))
            self.assertTrue(entry["toolDefault"])
            self.assertFalse(entry["reviewerConfirmed"])

    def test_generate_flags_criteria_source_drift_without_forcing_disposition(self):
        _, manifest = generate(self.schema_bytes, self.catalog_bytes())
        by_definition = {entry["definitionId"]: entry for entry in manifest["rows"]}
        drifted = by_definition["SYN-DRIFTED-SOURCE"]
        self.assertTrue(drifted["criteriaSourceDrift"])
        self.assertIsNotNone(drifted["criteriaSourceDriftDetail"])
        self.assertEqual(drifted["proposedStatus"], "applicable")
        self.assertFalse(by_definition["SYN-APPLICABLE"]["criteriaSourceDrift"])

    def test_generate_real_digests_for_schema_definition_subject(self):
        catalog_bytes = self.catalog_bytes()
        facts, _ = generate(self.schema_bytes, catalog_bytes)
        self.assertEqual(facts["schemaRef"]["sha256"], sha(self.schema_bytes))
        self.assertEqual(facts["definitionRef"]["sha256"], sha(catalog_bytes))
        self.assertNotEqual(facts["schemaRef"]["sha256"], "0" * 64)
        self.assertEqual(facts["pins"]["subjectRef"]["kind"], "git-commit")
        self.assertEqual(facts["pins"]["subjectRef"]["commit"], HEX40_A)

    def test_generate_roles_stay_unresolved_placeholders(self):
        facts, _ = generate(self.schema_bytes, self.catalog_bytes())
        for role in ("inspector", "reviewer", "approver"):
            self.assertEqual(facts["roles"][role]["principalId"], "UNASSIGNED")

    def test_generate_rejects_catalog_without_active_rows(self):
        catalog = synthetic_catalog()
        for item in catalog["rows"]:
            item["lifecycle"] = "retired"
        with self.assertRaises(Failure):
            generate(self.schema_bytes, canonical(catalog))

    def test_generate_rejects_malformed_catalog(self):
        catalog = synthetic_catalog()
        del catalog["groups"]
        with self.assertRaises(Failure):
            generate(self.schema_bytes, canonical(catalog))

    def test_render_plan_markdown_round_trips_via_marked_facts(self):
        catalog_bytes = self.catalog_bytes()
        facts, manifest = generate(self.schema_bytes, catalog_bytes)
        summary = manifest_summary(manifest)
        plan_bytes = render_plan_markdown(facts, sha(self.schema_bytes), sha(catalog_bytes), summary)
        # inspection_core.marked_facts is the exact #171 parser; the draft must be real input to it.
        self.assertEqual(marked_facts(plan_bytes, "plan"), facts)

    def test_build_inventory_drops_non_active_row_ids(self):
        catalog = synthetic_catalog()
        catalog["inventory"].append(inventory_entry(
            "file:synthetic/shared.ts", ["SYN-APPLICABLE", "SYN-RETIRED"]))
        active_ids = {r["id"] for r in catalog["rows"] if r["lifecycle"] == "active"}
        inventory = build_inventory(catalog, active_ids)
        shared = next(entry for entry in inventory if entry["id"] == "file:synthetic/shared.ts")
        self.assertEqual(shared["rowIds"], ["SYN-APPLICABLE:a"])


class PlanDraftReviewRoundTrip(unittest.TestCase):
    """Generate -> review -> amend: confirms the manifest distinguishes tool-default rows
    from reviewer-confirmed ones, and that confirmed rows (only) change in the regenerated Plan."""

    @classmethod
    def setUpClass(cls):
        runtime()
        cls.schema_bytes = framework("ledger.schema.json")

    def test_apply_review_updates_only_named_rows(self):
        catalog_bytes = canonical(synthetic_catalog())
        facts, manifest = generate(self.schema_bytes, catalog_bytes)
        before = copy.deepcopy(manifest)

        amendments = [{
            "rowId": "SYN-AMBIGUOUS:a", "status": "not-applicable",
            "rationale": "Reviewer confirmed: this subject was decommissioned on 2026-12-01.",
            "reviewer": "synthetic-reviewer", "confirmedAt": "2026-12-11T00:00:00Z",
        }]
        manifest = apply_review(manifest, amendments)
        facts = apply_manifest_to_rows(facts, manifest)

        confirmed = next(e for e in manifest["rows"] if e["rowId"] == "SYN-AMBIGUOUS:a")
        self.assertTrue(confirmed["reviewerConfirmed"])
        self.assertFalse(confirmed["toolDefault"])
        self.assertEqual(confirmed["confirmedStatus"], "not-applicable")
        self.assertEqual(confirmed["confirmedBy"], "synthetic-reviewer")

        untouched = next(e for e in manifest["rows"] if e["rowId"] == "SYN-APPLICABLE:a")
        before_entry = next(e for e in before["rows"] if e["rowId"] == "SYN-APPLICABLE:a")
        self.assertEqual(untouched, before_entry)
        self.assertFalse(untouched["reviewerConfirmed"])
        self.assertTrue(untouched["toolDefault"])

        row_by_id = {row["id"]: row for row in facts["rows"]}
        self.assertEqual(row_by_id["SYN-AMBIGUOUS:a"]["applicability"],
                         {"status": "not-applicable", "rationale": amendments[0]["rationale"]})
        self.assertEqual(row_by_id["SYN-APPLICABLE:a"]["applicability"]["status"], "applicable")

        summary = manifest_summary(manifest)
        self.assertEqual(summary, {"rows": 5, "toolDefault": 4, "reviewerConfirmed": 1})

        contract = Contract(self.schema_bytes)
        for scope_row in facts["rows"]:
            self.assertTrue(contract.check(scope_row, name="v2ScopeRow"), scope_row)

    def test_apply_review_rejects_unknown_row_and_bad_status(self):
        catalog_bytes = canonical(synthetic_catalog())
        _, manifest = generate(self.schema_bytes, catalog_bytes)
        with self.assertRaises(Failure):
            apply_review(copy.deepcopy(manifest), [{"rowId": "NOPE:a", "status": "applicable",
                                                     "rationale": "x"}])
        with self.assertRaises(Failure):
            apply_review(copy.deepcopy(manifest), [{"rowId": "SYN-APPLICABLE:a", "status": "maybe",
                                                     "rationale": "x"}])
        with self.assertRaises(Failure):
            apply_review(copy.deepcopy(manifest), [{"rowId": "SYN-APPLICABLE:a", "status": "applicable",
                                                     "rationale": "   "}])


class PlanDraftCli(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        runtime()

    def test_generate_then_apply_review_round_trip_via_files(self):
        if os.name != "nt" and not hasattr(os, "O_NOFOLLOW"):
            self.skipTest("Descriptor-relative no-follow operations unavailable")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            schema_path = root / "schema.json"
            catalog_path = root / "catalog.json"
            schema_path.write_bytes(framework("ledger.schema.json"))
            catalog_path.write_bytes(canonical(synthetic_catalog()))
            plan_path = root / "plan-draft.md"
            manifest_path = root / "manifest.json"

            code = main([
                "--mode", "generate", "--schema", str(schema_path), "--catalog", str(catalog_path),
                "--plan-output", str(plan_path), "--manifest-output", str(manifest_path),
            ])
            self.assertEqual(code, 0)
            self.assertTrue(plan_path.exists())
            manifest = strict_json(manifest_path.read_bytes())
            self.assertEqual(len(manifest["rows"]), 5)
            self.assertTrue(all(entry["toolDefault"] for entry in manifest["rows"]))
            plan_text = plan_path.read_text()
            self.assertIn("inspection-plan-facts:0.2.0-pilot", plan_text)
            self.assertIn("UNREVIEWED", plan_text)

            amendments_path = root / "amendments.json"
            amendments_path.write_bytes(canonical([{
                "rowId": "SYN-AMBIGUOUS:a", "status": "not-applicable",
                "rationale": "Reviewer confirmed via CLI round trip.",
                "reviewer": "synthetic-reviewer", "confirmedAt": "2026-12-11T00:00:00Z",
            }]))
            reviewed_plan = root / "plan-reviewed.md"
            reviewed_manifest = root / "manifest-reviewed.json"
            code = main([
                "--mode", "apply-review", "--schema", str(schema_path), "--catalog", str(catalog_path),
                "--manifest", str(manifest_path), "--amendments", str(amendments_path),
                "--plan-output", str(reviewed_plan), "--manifest-output", str(reviewed_manifest),
            ])
            self.assertEqual(code, 0)
            updated = strict_json(reviewed_manifest.read_bytes())
            confirmed = [e for e in updated["rows"] if e["reviewerConfirmed"]]
            defaulted = [e for e in updated["rows"] if not e["reviewerConfirmed"]]
            self.assertEqual(len(confirmed), 1)
            self.assertEqual(confirmed[0]["rowId"], "SYN-AMBIGUOUS:a")
            self.assertEqual(len(defaulted), 4)

    def test_main_reports_config_failure_as_nonzero(self):
        code = main(["--mode", "generate", "--schema", "/nonexistent/schema.json",
                     "--catalog", "/nonexistent/catalog.json", "--plan-output", "/tmp/x.md",
                     "--manifest-output", "/tmp/x.json"])
        self.assertNotEqual(code, 0)

    def test_apply_review_requires_manifest_and_amendments(self):
        if os.name != "nt" and not hasattr(os, "O_NOFOLLOW"):
            self.skipTest("Descriptor-relative no-follow operations unavailable")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            schema_path = root / "schema.json"
            catalog_path = root / "catalog.json"
            schema_path.write_bytes(framework("ledger.schema.json"))
            catalog_path.write_bytes(canonical(synthetic_catalog()))
            parser = arguments()
            args = parser.parse_args([
                "--mode", "apply-review", "--schema", str(schema_path), "--catalog", str(catalog_path),
                "--plan-output", str(root / "p.md"), "--manifest-output", str(root / "m.json"),
            ])
            with self.assertRaises(Failure):
                run(args)


if __name__ == "__main__":
    unittest.main()
