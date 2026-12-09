"""Compare snapshots against the externally registered local history."""

import re

from inspection_core import (
    Failure, digest, freeze_payload, ledger_digest, projection, scope_row, strict_json, time_key,
)
from local_trust import identity


def snapshot(inspection, ref, pointer):
    data = inspection.material(ref, pointer, checks={"snapshot", "history"})
    if data is None:
        return None
    try:
        value = strict_json(data)
    except Failure as error:
        inspection.d.failure(error, pointer)
        return None
    if not inspection.need(isinstance(value, dict) and value.get("kind") == "run"
                           and inspection.contract.check(value), "HISTORY", pointer):
        return None
    inspection.record_links(ref["sha256"], value)
    if not inspection.need(value["state"] in {"finalized", "frozen"} and not value["exampleOnly"]
                           and value["scopeDigest"] == projection("freeze-v1", freeze_payload(value)),
                           "HISTORY", pointer):
        return None
    if value["state"] == "finalized":
        if not inspection.need(ledger_digest(value) == value["finalization"]["ledgerDigest"],
                               "DIGEST", pointer):
            return None
    return value


def compare_attempts(inspection, past, current, pointer):
    old_rows = {row["id"]: row for row in past["rows"]}
    new_rows = {row["id"]: row for row in current["rows"]}
    inspection.need(old_rows.keys() == new_rows.keys(), "HISTORY", pointer)
    for key in old_rows.keys() & new_rows.keys():
        before, after = old_rows[key], new_rows[key]
        history = before["attempts"]
        inspection.need(history == after["attempts"][:len(history)], "HISTORY", pointer)
        inspection.need(before["disposition"] != "Blocked" or after["disposition"] != "N/A",
                        "HISTORY", pointer)


def verify_history(inspection):
    run = inspection.run
    resolver = inspection.resolver
    key = (run["runId"], run["scopeRevision"])
    registered = resolver.history.get(key)
    inspection.need(registered is not None, "HISTORY", "", 3)
    if "frozenRef" not in run:
        inspection.need(run["state"] == "frozen" and all(
            row["disposition"] in {"Pending", "N/A"} and not row["attempts"] for row in run["rows"]
        ), "HISTORY", "/frozenRef")
        if registered:
            inspection.need(registered["workingHead"] is None, "HISTORY", "/frozenRef")
    else:
        baseline = snapshot(inspection, run["frozenRef"], "/frozenRef")
        if baseline:
            inspection.need(baseline["state"] == "frozen" and "frozenRef" not in baseline
                            and freeze_payload(run) == freeze_payload(baseline)
                            and run["approvalRef"] == baseline["approvalRef"]
                            and all(row["disposition"] in {"Pending", "N/A"} and not row["attempts"]
                                    for row in baseline["rows"]), "HISTORY", "/frozenRef")
        head = None if registered is None else registered["workingHead"]
        if inspection.need(head is not None, "HISTORY", "/frozenRef", 3):
            prior = snapshot(inspection, head, "/frozenRef")
            if prior:
                inspection.need(prior["scopeDigest"] == run["scopeDigest"]
                                and prior["revision"] <= run["revision"], "HISTORY", "/frozenRef")
                compare_attempts(inspection, prior, run, "/frozenRef")
    if "scopeChange" in run:
        verify_scope_change(inspection)
    if "correctionOf" in run:
        verify_correction(inspection, registered)
    elif registered:
        inspection.need(registered["finalizedHead"] is None, "HISTORY", "/correctionOf")


def verify_scope_change(inspection):
    run = inspection.run
    change = run["scopeChange"]
    prior = snapshot(inspection, change["previousLedgerRef"], "/scopeChange/previousLedgerRef")
    baseline = snapshot(inspection, change["previousFrozenRef"], "/scopeChange/previousFrozenRef")
    registered = inspection.resolver.history.get((run["runId"], run["scopeRevision"] - 1))
    if inspection.need(registered and registered["workingHead"], "HISTORY", "/scopeChange", 3):
        inspection.need(change["previousLedgerRef"] == registered["workingHead"],
                        "HISTORY", "/scopeChange")
    if prior and baseline:
        inspection.need(baseline["state"] == "frozen" and "frozenRef" not in baseline
                        and prior.get("frozenRef", change["previousFrozenRef"]) == change["previousFrozenRef"]
                        and prior["runId"] == baseline["runId"] == run["runId"]
                        and prior["planRef"] != run["planRef"]
                        and prior["scopeRevision"] == baseline["scopeRevision"]
                        == change["previousScopeRevision"] == run["scopeRevision"] - 1
                        and prior["scopeDigest"] == baseline["scopeDigest"] == change["previousScopeDigest"],
                        "HISTORY", "/scopeChange")
        compare_scope_rows(inspection, prior, change)
    covered = {run["runId"], *(entry["rowId"] for entry in change["changes"])}
    inspection.attest(change["reviewRef"], "/scopeChange/reviewRef", "scope-change", "freeze-v1",
                      inspection.scope_digest, covered, "reviewer", prior=True)


def compare_scope_rows(inspection, prior, change):
    run = inspection.run
    previous = {row["id"]: row for row in prior["rows"]}
    current = inspection.rows
    declared = {entry["rowId"]: entry for entry in change["changes"]}
    inspection.need(len(declared) == len(change["changes"]), "HISTORY", "/scopeChange/changes")
    inspection.need(set(declared) <= previous.keys() | current.keys(), "HISTORY", "/scopeChange/changes")
    pins_equal = prior["pins"] == run["pins"] and prior["fixturePins"] == run["fixturePins"]
    for key in previous.keys() | current.keys():
        old, new = previous.get(key), current.get(key)
        entry = declared.get(key)
        before = old["attempts"] if old else []
        after = new["attempts"] if new else []
        identical = old is not None and new is not None and pins_equal and scope_row(old) == scope_row(new)
        if old is None:
            allowed = {"added"}
        elif new is None:
            allowed = {"removed"}
        elif identical:
            allowed = {"retained", "reset"}
        else:
            allowed = {"reset"}
        if entry is None:
            inspection.need(identical and not before and not after, "HISTORY", "/scopeChange/changes")
            continue
        inspection.need(entry["action"] in allowed and entry["priorAttemptIds"] == [a["id"] for a in before],
                        "HISTORY", "/scopeChange/changes")
        if entry["action"] == "retained" and after:
            inspection.need(before == after[:len(before)], "HISTORY", "/scopeChange/changes")
        if entry["action"] == "reset":
            inspection.need(not ({a["id"] for a in before} & {a["id"] for a in after}),
                            "HISTORY", "/scopeChange/changes")


ABSENT = object()
FINAL_FIELDS = ("assurance", "rationale", "qualifiedGapRowIds", "qualifiedGaps")
DOMAINS = ("rows", "scopeDigest", "frozenRef", "approvalRef", "scopeChange")


def correction_domains(run):
    values = {key: run[key] for key in DOMAINS if key in run}
    final = run.get("finalization", {})
    values["finalization"] = {key: final[key] for key in FINAL_FIELDS if key in final}
    return values


def pointer_parts(pointer):
    if re.search(r"~(?![01])", pointer):
        raise ValueError
    return tuple(part.replace("~1", "/").replace("~0", "~") for part in pointer.split("/")[1:])


def get(value, parts):
    for key in parts:
        if isinstance(value, dict):
            value = value.get(key, ABSENT)
        elif isinstance(value, list) and re.fullmatch(r"0|[1-9][0-9]{0,8}", key):
            index = int(key)
            value = value[index] if index < len(value) else ABSENT
        else:
            return ABSENT
    return value


def value_digest(value):
    return digest({"present": False} if value is ABSENT else {"present": True, "value": value})


def all_changes_listed(before, after, pointers):
    stack = [((), before, after)]
    while stack:
        path, left, right = stack.pop()
        if path in pointers or left == right:
            continue
        if isinstance(left, dict) and isinstance(right, dict):
            stack.extend((path + (key,), left.get(key, ABSENT), right.get(key, ABSENT))
                         for key in left.keys() | right.keys())
        elif isinstance(left, list) and isinstance(right, list):
            stack.extend((path + (str(i),), left[i] if i < len(left) else ABSENT,
                          right[i] if i < len(right) else ABSENT)
                         for i in range(max(len(left), len(right))))
        else:
            return False
    return True


def verify_correction(inspection, registered):
    run = inspection.run
    correction = run["correctionOf"]
    ref = correction["snapshotRef"]
    registered_ref = registered and registered["finalizedHead"]
    if registered_ref is None and "scopeChange" in run:
        old_key = (run["runId"], run["scopeRevision"] - 1)
        old_registration = inspection.resolver.history.get(old_key)
        registered_ref = old_registration and old_registration["finalizedHead"]
    if inspection.need(registered_ref is not None, "HISTORY", "/correctionOf", 3):
        inspection.need(identity(ref) == identity(registered_ref), "HISTORY", "/correctionOf/snapshotRef")
    prior = snapshot(inspection, ref, "/correctionOf/snapshotRef")
    if prior is None:
        return
    inspection.need(prior["state"] == "finalized" and prior["runId"] == correction["runId"] == run["runId"]
                    and prior["revision"] == correction["revision"] == run["revision"] - 1
                    and prior.get("finalization", {}).get("ledgerDigest") == correction["ledgerDigest"]
                    and (prior["scopeRevision"] == run["scopeRevision"]
                         or prior["scopeRevision"] == run["scopeRevision"] - 1 and "scopeChange" in run),
                    "HISTORY", "/correctionOf")
    if "finalization" in run and "finalization" in prior:
        inspection.need(time_key(prior["finalization"]["decidedAt"])
                        <= time_key(run["finalization"]["decidedAt"]),
                        "HISTORY", "/correctionOf")
    if prior["scopeRevision"] == run["scopeRevision"]:
        compare_attempts(inspection, prior, run, "/correctionOf")
    before, after = correction_domains(prior), correction_domains(run)
    pointers = set()
    for change in correction["changes"]:
        try:
            parts = pointer_parts(change["pointer"])
        except ValueError:
            inspection.d.add("HISTORY", "/correctionOf/changes")
            continue
        inspection.need(parts not in pointers, "HISTORY", "/correctionOf/changes")
        pointers.add(parts)
        old, new = get(before, parts), get(after, parts)
        inspection.need(old != new and value_digest(old) == change["beforeDigest"]
                        and value_digest(new) == change["afterDigest"], "DIGEST", "/correctionOf/changes")
    for parts in pointers:
        inspection.need(not any(parts[:i] in pointers for i in range(1, len(parts))),
                        "HISTORY", "/correctionOf/changes")
    inspection.need(all_changes_listed(before, after, pointers), "HISTORY", "/correctionOf/changes")
    if "reportRef" in prior and "reportRef" in run:
        inspection.material(prior["reportRef"], "/correctionOf", checks={"prior-report-comparison"},
                            binding=digest([prior["reportRef"], run["reportRef"], correction["reason"]]))
