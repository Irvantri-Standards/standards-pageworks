"""Generate a deterministic Markdown view from a freshly validated Ledger."""

import os
import string
import sys
import unicodedata
from collections import Counter
from pathlib import Path

from inspection_core import URL, Diagnostics, Failure, canonical
from local_files import publish
from semantics import effective
from validate import arguments, check, emit, inputs

COLUMNS = (
    "Run row ID", "Group", "Inventory IDs", "Subject / state",
    "Criterion source / version / ref / clause", "Expectation", "Method", "Fixture IDs / variant",
    "Context", "Criticality / protection", "Applicability", "Disposition", "Attempt ID / history",
    "Actual / measurement / grade", "Evidence IDs / integrity / access", "Finding / issue",
    "Blocker owner / retry", "Rationale / reviewer",
)
ESCAPES = set(string.punctuation)
DISPOSITIONS = ("Pass", "Fail", "Blocked", "Pending", "N/A")


def plain(value):
    if URL.search(value):
        return "Redacted"
    result = []
    for char in value.replace("\r\n", "\n").replace("\r", "\n"):
        if char == "\n":
            result.append("&#10;")
        elif unicodedata.category(char) in {"Cc", "Cf", "Zl", "Zp"}:
            result.append("&#65533;")
        elif char in ESCAPES:
            result.append(f"&#{ord(char)};")
        else:
            result.append(char)
    return "".join(result)


def table(values):
    return "| " + " | ".join(plain(str(value)) for value in values) + " |"


def ratio(numerator, denominator):
    if not denominator:
        return "N/A (0/0)"
    tenths, remainder = divmod(numerator * 1000, denominator)
    rounded = tenths + (2 * remainder >= denominator)
    return f"{numerator}/{denominator}={rounded // 10}.{rounded % 10}%"


def metrics(rows):
    counts = Counter(row["disposition"] for row in rows)
    p, f, b, u, n = (counts[name] for name in DISPOSITIONS)
    a = p + f + b + u
    r = a + n
    return (p, f, b, u, n, r, a, ratio(p + f, a), ratio(p, p + f),
            ratio(b + u, a), ratio(n, r))


def reference(ref):
    if "sha256" in ref:
        return ref["kind"] + " SHA-256 " + ref["sha256"]
    return "Git object " + ref["commit"]


def combined(*parts):
    return " / ".join(part for part in parts if part)


def row_values(row, inventory, mode):
    base = row["definition"]
    criterion = base["criterion"]
    applicability = row["applicability"]
    fixtures = row["fixtureVariant"]
    selected = next((a for a in row["attempts"] if a["id"] == row.get("currentAttemptId")), {})
    result = selected.get("result", {})
    blocker = selected.get("blocker", {})
    ids = base["inventory"]
    protections = []
    for key in ids:
        item = inventory[key]["protection"]
        protections.append(combined(item["changeRisk"], "protected" if item["protected"] else "",
                                    "finalized" if item["finalized"] else ""))
    flags = []
    for field in ("mandatory", "requiresBuild"):
        flags.append(f"{field} {str(base[field]).lower()} to {str(effective(row, field)).lower()}")
    evidence = [
        combined(item["id"], item["reference"]["sha256"], item["classification"],
                 "integrity verified", "access verified")
        for item in result.get("evidence", [])
    ]
    attempts = ", ".join(
        f"{entry['id']} {entry['outcome']}" + (
            f" supersedes {entry['supersedes']}" if "supersedes" in entry else ""
        ) for entry in row["attempts"]
    )
    rationale = [applicability["rationale"], *(item["rationale"] for item in row["overrides"])]
    if row["disposition"] == "N/A":
        rationale.append("Proposed review" if mode == "draft" else "Approved scope review verified")
    if row.get("selectionReviewRef"):
        rationale.append("Selection review " + reference(row["selectionReviewRef"]))
    actual = combined(result.get("actual"), result.get("measurement"), result.get("grade"))
    if row["disposition"] == "Pending":
        actual = "Not executed"
    return (
        row["id"], base["group"], ", ".join(ids), combined(base["subject"], base["state"]),
        combined(*(criterion[key] for key in ("source", "version", "ref", "clause"))),
        criterion["expectation"], base["method"], combined(", ".join(fixtures["fixtureIds"]), fixtures["id"]),
        canonical(row["context"]).decode("utf-8"),
        combined(base["criticality"], ", ".join(protections), ", ".join(flags)),
        applicability["status"], row["disposition"], combined(selected.get("id"), attempts),
        actual, ", ".join(evidence),
        combined(", ".join(result.get("findingIds", [])),
                 ", ".join(reference(ref) for ref in result.get("issueRefs", []))),
        combined(blocker.get("ownerId"), blocker.get("prerequisite"), blocker.get("retryCondition")),
        combined(*rationale),
    )


def project(inspection):
    mode = inspection.d.mode
    run = inspection.run
    lines = [
        "# Inspection Ledger", "", f"Mode — {mode}",
        f"Run — {plain(run['runId'])}", f"Scope revision — {run['scopeRevision']}",
        f"Revision — {run['revision']}",
        f"Schema — SHA-256 {inspection.schema_sha}",
        f"Catalog — SHA-256 {inspection.catalog_sha}",
        f"Plan — {plain(reference(run['planRef']))}" if mode != "draft" else "Plan — unverified",
        "Verification — draft preview. Prerequisites remain unverified." if mode == "draft"
        else "Verification — validated against the supplied local trust bundle.",
    ]
    for key in ("scopeDigest", "resultContentDigest", "candidateDigest"):
        if key in run:
            lines.append(f"{key} — {run[key]}")
    if "finalization" in run:
        final = run["finalization"]
        lines.extend((f"ledgerDigest — {final['ledgerDigest']}",
                      f"Recorded assurance — {plain(final['assurance'])}",
                      f"Recorded recommendation — {plain(inspection.report['releaseRecommendation'])}"))
    lines.extend(("", "| " + " | ".join(COLUMNS) + " |",
                  "| " + " | ".join(("---",) * len(COLUMNS)) + " |"))
    rows = sorted(run["rows"], key=lambda row: (
        row["definition"]["group"], row["definition"]["id"], row["id"]
    ))
    lines.extend(table(row_values(row, inspection.inventory, mode)) for row in rows)
    lines.extend(("", "## Coverage", "",
                  "| Stratum | P | F | B | U | N | R | A | Completeness | Executed pass rate | Unverified | N/A |",
                  "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |"))
    strata = [("All", rows)]
    strata += [(level, [row for row in rows if row["definition"]["criticality"] == level])
               for level in ("high", "normal", "low")]
    strata += [(label, [row for row in rows if effective(row, "mandatory") == mandatory])
               for label, mandatory in (("Mandatory", True), ("Nonmandatory", False))]
    for label, selected in strata:
        values = (label, *metrics(selected))
        lines.append("| " + " | ".join(map(str, values)) + " |")
    items = list(inspection.inventory.values())
    scope = [item for item in items if item["scope"] == "in"]
    excluded = sum(item["scope"] == "excluded" for item in items)
    reference_only = sum(item["scope"] == "reference-only" for item in items)
    lines.extend(("", "## Inventory", "", f"Mapped in scope — {ratio(sum(bool(i['rowIds']) for i in scope), len(scope))}",
                  f"Excluded — {ratio(excluded, len(items))}", f"Reference-only — {reference_only}"))
    return ("\n".join(lines) + "\n").encode("utf-8")


def write_new(path, data, args, resolver):
    target = Path(os.path.abspath(path))
    protected = {Path(os.path.abspath(item)) for item in inputs(args)} | resolver.paths
    if target in protected:
        raise Failure("RENDER")
    publish(target, data)


def main(argv=None):
    try:
        args = arguments(render=True).parse_args(argv)
        diagnostics, inspection = check(args)
    except Failure as error:
        diagnostics = Diagnostics(None)
        diagnostics.failure(error)
    if not diagnostics.code:
        try:
            data = project(inspection)
            if args.output is None:
                sys.stdout.buffer.write(data)
            else:
                write_new(args.output, data, args, inspection.resolver)
        except Failure as error:
            diagnostics.failure(error)
        except (OSError, ValueError):
            diagnostics.add("RENDER")
        except (AttributeError, NotImplementedError):
            diagnostics.add("CONFIG", code=4)
    if diagnostics.code:
        emit(diagnostics, sys.stderr)
    return diagnostics.code


if __name__ == "__main__":
    sys.exit(main())
