"""Draft a mechanical v2PlanFacts block plus a review-tracking manifest from the coverage catalog.

See https://github.com/Irvantri-Standards/standards-pageworks/issues/189. This tool never decides
a row's real applicability, never names a Plan role's principalId, and never freezes or executes
anything; it only fills what the catalog itself already states and flags everything else for a
human reviewer. The committed Plan is only ever the fully reviewer-confirmed output of ``apply-review``.
"""

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

from inspection_core import (
    VERSION, Contract, Failure, canonical, only, read_bytes, runtime, sha, strict_json,
)
from local_files import publish

UNRESOLVED_SHA = "0" * 64
DEFAULT_RATIONALE = "Default under E1 comprehensive scope; not yet reviewer-confirmed."
PLACEHOLDER = "TBD -- plan-draft placeholder; reviewer must set the actual value before freeze."
DEFINITION_FIELDS = ("id group inventory subject state criterion method fixtureIds "
                     "contextKind criticality trace lifecycle mandatory requiresBuild")
OVERRIDE_FIELDS = "field original effective rationale"
CONTEXT_FIELDS = {
    "ui": ("route", "locator", "host", "state", "browser", "os", "theme"),
    "publication": ("artifact", "edition", "pageOrSlide", "format", "measurementTool"),
    "technical": ("path", "symbol", "environment", "tool", "version"),
}
MANIFEST_VERSION = "plan-draft-manifest-1"


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def active_rows(catalog):
    return [row for row in catalog.get("rows", []) if row.get("lifecycle") == "active"]


def fixture_ids(catalog):
    return {entry["id"] for entry in catalog.get("fixtures", []) if "id" in entry}


def criteria_pins(catalog):
    return {entry["id"]: entry for entry in catalog.get("criteriaSources", []) if "id" in entry}


def missing_fixtures(row, fixtures):
    return [fid for fid in row.get("fixtureIds", []) if fid not in fixtures]


def named_limitation(row, limitations):
    row_id = row["id"]
    for text in limitations:
        if isinstance(text, str) and re.search(re.escape(row_id), text):
            return text
    return None


def propose_applicability(row, fixtures, limitations):
    """Propose a disposition. Only a grounded, independently checkable catalog signal
    ever yields not-applicable; everything else is an explicitly flagged tool default."""
    missing = missing_fixtures(row, fixtures)
    if missing:
        rationale = (
            f"Catalog signal: row '{row['id']}' depends on fixtureIds {missing!r}, which are not "
            f"defined in the catalog's fixtures list (defined fixture ids: {sorted(fixtures)!r})."
        )
        return "not-applicable", rationale, "missing-fixture"
    limitation = named_limitation(row, limitations)
    if limitation is not None:
        rationale = f"Catalog signal: a catalog limitations entry names this row verbatim: {limitation!r}"
        return "not-applicable", rationale, "limitations-named"
    return "applicable", DEFAULT_RATIONALE, "none"


def criteria_source_drift(row, pins):
    """Flag (never silently fix) a row whose criterion no longer matches the catalog's own pin."""
    source = row["criterion"]["source"]
    pin = pins.get(source)
    if pin is None:
        return True, f"Criterion source {source!r} has no matching entry in catalog.criteriaSources."
    if pin.get("version") != row["criterion"]["version"] or pin.get("ref") != row["criterion"]["ref"]:
        return True, (
            f"Row criterion {source!r} is pinned at version {row['criterion']['version']!r} / "
            f"ref {row['criterion']['ref']!r}, but catalog.criteriaSources now pins {source!r} at "
            f"version {pin.get('version')!r} / ref {pin.get('ref')!r}."
        )
    return False, None


def mechanical_overrides(row):
    overrides = row.get("overrides")
    if not isinstance(overrides, list):
        return []
    result = []
    for item in overrides:
        if isinstance(item, dict) and all(key in item for key in OVERRIDE_FIELDS.split()):
            result.append(only(item, OVERRIDE_FIELDS))
    return result


def fixture_variant(row, fixtures):
    ids = row.get("fixtureIds", [])
    if ids and all(fid in fixtures for fid in ids):
        return {"id": "mechanical", "fixtureIds": list(ids)}
    # Empty definition.fixtureIds, or (separately flagged above) an id the catalog does not
    # define: reuse the repo's existing "illustrative" / "unresolved-corpus" sentinel pattern
    # (docs/audits/framework/example-pageworks-ledger.json) rather than inventing a real pin.
    return {"id": "illustrative", "fixtureIds": ["unresolved-corpus"]}


def default_context(context_kind):
    fields = CONTEXT_FIELDS[context_kind]
    context = {field: PLACEHOLDER for field in fields}
    if context_kind == "ui":
        context["viewport"] = {"width": 1, "height": 1}
        context["input"] = "none"
    return context


def build_scope_row(row, fixtures, limitations):
    status, rationale, signal = propose_applicability(row, fixtures, limitations)
    definition = only(row, DEFINITION_FIELDS)
    scope_row = {
        "id": f"{row['id']}:a",
        "definition": definition,
        "overrides": mechanical_overrides(row),
        "context": default_context(definition["contextKind"]),
        "applicability": {"status": status, "rationale": rationale},
        "fixtureVariant": fixture_variant(row, fixtures),
    }
    return scope_row, status, rationale, signal


def manifest_entry(row, scope_row, status, rationale, signal, drift, drift_detail):
    return {
        "rowId": scope_row["id"],
        "definitionId": row["id"],
        "proposedStatus": status,
        "proposedRationale": rationale,
        "signal": signal,
        "criteriaSourceDrift": drift,
        "criteriaSourceDriftDetail": drift_detail,
        "toolDefault": True,
        "reviewerConfirmed": False,
        "confirmedStatus": None,
        "confirmedRationale": None,
        "confirmedBy": None,
        "confirmedAt": None,
    }


def unresolved_ref(object_id, label=None):
    return {
        "kind": "artifact", "namespace": "plan-draft", "revision": "unresolved",
        "objectId": object_id, "sha256": UNRESOLVED_SHA,
        "label": label or "Illustrative unresolved identity; draft only, never execution evidence.",
    }


def artifact_ref(namespace, object_id, data):
    return {
        "kind": "artifact", "namespace": namespace, "revision": VERSION, "objectId": object_id,
        "sha256": sha(data), "label": "Real exact-byte SHA-256 of the exact file supplied at generation time.",
    }


def subject_ref(catalog):
    commit = catalog.get("planningPins", {}).get("pageworks")
    if not isinstance(commit, str) or not re.fullmatch(r"[0-9a-f]{40}|[0-9a-f]{64}", commit):
        raise Failure("SCHEMA")
    return {
        "kind": "git-commit", "namespace": "github.com/Irvantri-Standards/standards-pageworks",
        "revision": "main", "commit": commit,
        "label": "Real catalog planningPins.pageworks subject commit; not a byte digest.",
    }


def unresolved_role():
    return {
        "principalId": "UNASSIGNED",
        "authorityRef": unresolved_ref("authority"),
        "capabilityRefs": [unresolved_ref("capability")],
    }


def default_policy(generated_at):
    return {
        "policyRefs": [unresolved_ref("policy")],
        "assessmentTime": generated_at,
        "methods": ["Illustrative placeholder; reviewer selects and approves actual methods before freeze."],
        "allowedContextDigests": [UNRESOLVED_SHA],
        "evidenceRequirements": PLACEHOLDER,
        "accessRequirements": PLACEHOLDER,
        "retentionRequirements": PLACEHOLDER,
        "sanitizationRequirements": PLACEHOLDER,
        "qualifiedGapPolicy": PLACEHOLDER,
        "samplingLimitations": PLACEHOLDER,
    }


def inventory_reference(entry):
    return unresolved_ref("inventory", "Illustrative unresolved sha256; catalog blob "
                          f"{entry.get('blob', '?')!r} at path {entry.get('path', '?')!r}.")


def build_inventory(catalog, active_ids):
    result = []
    for entry in catalog.get("inventory", []):
        row_ids = [f"{rid}:a" for rid in entry.get("rowIds", []) if rid in active_ids]
        result.append({
            "id": entry["id"],
            "subject": entry.get("path", entry["id"]),
            "reference": inventory_reference(entry),
            "group": entry["group"],
            "protection": only(entry["protection"], "protected finalized changeRisk"),
            "scope": entry["scope"],
            "rationale": entry["rationale"],
            "rowIds": row_ids,
        })
    return result


def generate(schema_bytes, catalog_bytes, run_id=None, generated_at=None):
    """Build a fresh (runId, rows, manifest) draft purely from the catalog's own content.

    Mechanical only: ids, definitions, overrides and (where catalog-defined) fixtureIds come
    straight from the catalog; applicability is a flagged default unless a grounded catalog
    signal exists; schemaRef/definitionRef are real SHA-256 of the supplied bytes; subjectRef
    is the catalog's own planningPins.pageworks commit. Everything the catalog cannot ground
    (roles, criteriaRefs, policyRefs, fixturePins, per-file inventory digests, row context)
    stays an explicitly labelled illustrative/unresolved placeholder, never an invention.
    """
    contract = Contract(schema_bytes)
    catalog = strict_json(catalog_bytes)
    if not isinstance(catalog, dict) or catalog.get("kind") != "definitions":
        raise Failure("SCHEMA")
    if not contract.check(catalog):
        raise Failure("SCHEMA")
    rows = active_rows(catalog)
    if not rows:
        raise Failure("SCHEMA")
    fixtures = fixture_ids(catalog)
    limitations = [text for text in catalog.get("limitations", []) if isinstance(text, str)]
    pins = criteria_pins(catalog)
    active_ids = {row["id"] for row in rows}

    scope_rows, manifest_rows = [], []
    for row in rows:
        scope_row, status, rationale, signal = build_scope_row(row, fixtures, limitations)
        drift, drift_detail = criteria_source_drift(row, pins)
        scope_rows.append(scope_row)
        manifest_rows.append(manifest_entry(row, scope_row, status, rationale, signal, drift, drift_detail))

    generated_at = generated_at or now_iso()
    run_id = run_id or "PAGEWORKS-E1-PLAN-DRAFT"
    facts = {
        "factsVersion": VERSION,
        "runId": run_id,
        "scopeRevision": 1,
        "activity": "Inspection",
        "subjectProfile": "Repository-Backed",
        "scopeMode": "comprehensive",
        "catalogFormatVersion": catalog.get("schemaVersion"),
        "schemaRef": artifact_ref("standards-pageworks-framework", "ledger-schema", schema_bytes),
        "definitionRef": artifact_ref("standards-pageworks-framework", "coverage-definitions", catalog_bytes),
        "pins": {"subjectRef": subject_ref(catalog), "criteriaRefs": [unresolved_ref("criterion")]},
        "roles": {role: unresolved_role() for role in ("inspector", "reviewer", "approver")},
        "policy": default_policy(generated_at),
        "inventory": build_inventory(catalog, active_ids),
        "exclusions": [],
        "fixturePins": [],
        "rows": scope_rows,
    }
    if not contract.check(facts, name="v2PlanFacts"):
        raise Failure("SCHEMA")
    for scope_row in scope_rows:
        if not contract.check(scope_row, name="v2ScopeRow"):
            raise Failure("SCHEMA")
    manifest = {
        "manifestVersion": MANIFEST_VERSION,
        "generatedAt": generated_at,
        "runId": run_id,
        "schemaSha256": sha(schema_bytes),
        "catalogSha256": sha(catalog_bytes),
        "rows": manifest_rows,
    }
    return facts, manifest


def apply_review(manifest, amendments):
    """Merge reviewer amendments into a manifest. Never touches rows an amendment does not name."""
    by_id = {entry["rowId"]: entry for entry in manifest["rows"]}
    for amendment in amendments:
        if not isinstance(amendment, dict):
            raise Failure("SCHEMA")
        row_id = amendment.get("rowId")
        status = amendment.get("status")
        rationale = amendment.get("rationale")
        if row_id not in by_id or status not in ("applicable", "not-applicable"):
            raise Failure("SCHEMA")
        if not isinstance(rationale, str) or not rationale.strip():
            raise Failure("SCHEMA")
        entry = by_id[row_id]
        entry.update(
            toolDefault=False,
            reviewerConfirmed=True,
            confirmedStatus=status,
            confirmedRationale=rationale,
            confirmedBy=amendment.get("reviewer"),
            confirmedAt=amendment.get("confirmedAt"),
        )
    return manifest


def effective_applicability(entry):
    if entry["reviewerConfirmed"]:
        return entry["confirmedStatus"], entry["confirmedRationale"]
    return entry["proposedStatus"], entry["proposedRationale"]


def apply_manifest_to_rows(facts, manifest):
    by_id = {entry["rowId"]: entry for entry in manifest["rows"]}
    for row in facts["rows"]:
        entry = by_id.get(row["id"])
        if entry is None:
            raise Failure("SCHEMA")
        status, rationale = effective_applicability(entry)
        row["applicability"] = {"status": status, "rationale": rationale}
    return facts


def manifest_summary(manifest):
    confirmed = sum(1 for entry in manifest["rows"] if entry["reviewerConfirmed"])
    return {"rows": len(manifest["rows"]), "toolDefault": len(manifest["rows"]) - confirmed,
            "reviewerConfirmed": confirmed}


def render_plan_markdown(facts, schema_sha, catalog_sha, summary):
    lines = [
        "# Mechanical Plan draft -- UNREVIEWED, UNAPPROVED, NOT FREEZE-READY (#189)",
        "",
        "Generated by scripts/inspection/plan_draft.py from the catalog. Every mechanical field "
        "below (id, definition, catalog-defined fixtureIds, overrides already explicit in the "
        "catalog) is copied unchanged; every applicability.status/rationale is either a grounded "
        "catalog signal (quoted verbatim) or an explicitly flagged, unreviewed default. roles.*."
        "principalId and every other identity below stay unresolved placeholders for the Owner. "
        "This block never authorizes execution, freeze, or approval of anything.",
        "",
        f"Schema -- SHA-256 {schema_sha}", f"Catalog -- SHA-256 {catalog_sha}",
        f"Rows -- {summary['rows']}; tool-default (unconfirmed) -- {summary['toolDefault']}; "
        f"reviewer-confirmed -- {summary['reviewerConfirmed']}",
        "", f"<!-- inspection-plan-facts:{VERSION} -->", "```json",
        canonical(facts).decode("utf-8"), "```", "<!-- /inspection-plan-facts -->", "",
    ]
    return ("\n".join(lines) + "\n").encode("utf-8")


class Arguments(argparse.ArgumentParser):
    def error(self, _message):
        raise Failure("CONFIG", 4)


def arguments():
    parser = Arguments(description=__doc__)
    parser.add_argument("--mode", choices=("generate", "apply-review"), required=True)
    parser.add_argument("--schema", type=Path, required=True)
    parser.add_argument("--catalog", type=Path, required=True)
    parser.add_argument("--plan-output", type=Path, required=True)
    parser.add_argument("--manifest-output", type=Path, required=True)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--amendments", type=Path)
    parser.add_argument("--run-id")
    return parser


def run(args):
    schema_bytes = read_bytes(args.schema)
    catalog_bytes = read_bytes(args.catalog)
    if args.mode == "generate":
        facts, manifest = generate(schema_bytes, catalog_bytes, run_id=args.run_id)
    else:
        if args.manifest is None or args.amendments is None:
            raise Failure("CONFIG", 4)
        manifest = strict_json(read_bytes(args.manifest))
        amendments = strict_json(read_bytes(args.amendments))
        if not isinstance(manifest, dict) or not isinstance(amendments, list):
            raise Failure("SCHEMA")
        if manifest.get("schemaSha256") != sha(schema_bytes) or manifest.get("catalogSha256") != sha(catalog_bytes):
            raise Failure("IDENTITY")
        facts, _ = generate(schema_bytes, catalog_bytes, run_id=manifest.get("runId"),
                            generated_at=manifest.get("generatedAt"))
        manifest = apply_review(manifest, amendments)
        facts = apply_manifest_to_rows(facts, manifest)
        contract = Contract(schema_bytes)
        for row in facts["rows"]:
            if not contract.check(row, name="v2ScopeRow"):
                raise Failure("SCHEMA")
    summary = manifest_summary(manifest)
    plan_bytes = render_plan_markdown(facts, sha(schema_bytes), sha(catalog_bytes), summary)
    manifest_bytes = canonical(manifest) + b"\n"
    publish(args.plan_output, plan_bytes)
    publish(args.manifest_output, manifest_bytes)
    return summary


def main(argv=None):
    try:
        args = arguments().parse_args(argv)
        runtime()
        summary = run(args)
        sys.stdout.write(json.dumps(summary) + "\n")
        return 0
    except Failure as error:
        sys.stderr.write(json.dumps({"error": error.rule, "message": str(error)}) + "\n")
        return error.code
    except (OSError, ValueError, KeyError):
        sys.stderr.write(json.dumps({"error": "CONFIG"}) + "\n")
        return 4


if __name__ == "__main__":
    sys.exit(main())
