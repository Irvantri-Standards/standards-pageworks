"""Offline primitives for the Pageworks inspection pilot."""

import hashlib
import json
import re
import sys
from datetime import datetime
from importlib.metadata import version

VERSION = "0.2.0-pilot"
SCHEMA_SHA = "192139a8128d24fa2e4e5fddf428eb84a75f198f4b6cac6ee3e06fa309558c45"
CATALOG_SHA = "78c9c08f6a70ec49f8059535c0d15da30da77e8ebcb408733e2bd9922651c3d5"
MAX_BYTES = 32 * 1024 * 1024
MAX_ENTRIES = 100_000
PACKAGES = {
    "jsonschema": "4.26.0",
    "attrs": "26.1.0",
    "jsonschema-specifications": "2025.9.1",
    "referencing": "0.37.0",
    "rpds-py": "2026.9.1",
}
MESSAGES = {
    "PARSE": "Invalid encoding or syntax.",
    "LIMIT": "Input exceeds contract limits.",
    "SCHEMA": "Input does not match the contract.",
    "VERSION": "Unsupported contract version.",
    "IDENTITY": "Immutable identity verification failed.",
    "SCOPE": "Scope verification failed.",
    "AUTHORITY": "Authority verification failed.",
    "ATTEMPT": "Attempt history verification failed.",
    "HISTORY": "Snapshot history verification failed.",
    "DIGEST": "Digest verification failed.",
    "EVIDENCE": "Evidence verification failed.",
    "REPORT": "Report consistency verification failed.",
    "RENDER": "Safe projection failed.",
    "CONFIG": "Required tool or configuration unavailable.",
}
KINDS = {2: "invalid", 3: "unverifiable", 4: "tool"}
SAFE_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,199}")
URL = re.compile(r"(?i)(?:\b[a-z][a-z0-9+.-]*://|\b(?:www\.|mailto:|data:|javascript:))")


class Failure(Exception):
    def __init__(self, rule, code=2, pointer=""):
        super().__init__(MESSAGES[rule])
        self.rule = rule
        self.code = code
        self.pointer = pointer


class Diagnostics:
    def __init__(self, mode):
        self.mode = mode
        self.entries = set()

    def add(self, rule, pointer="", code=2):
        self.entries.add(("IP-" + rule, pointer, "", KINDS[code], MESSAGES[rule]))

    def require(self, condition, rule, pointer="", code=2):
        if not condition:
            self.add(rule, pointer, code)
        return condition

    def failure(self, error, pointer=""):
        self.add(error.rule, pointer or error.pointer, error.code)

    @property
    def code(self):
        kinds = {entry[3] for entry in self.entries}
        return next((code for code in (4, 2, 3) if KINDS[code] in kinds), 0)

    def document(self):
        names = ("ruleId", "pointer", "rowId", "kind", "message")
        return {
            "mode": self.mode,
            "exitCode": self.code,
            "diagnostics": [
                {name: value for name, value in zip(names, entry) if name != "rowId" or value}
                for entry in sorted(self.entries)
            ],
        }


def runtime():
    if sys.version_info[:3] != (3, 13, 17):
        raise Failure("CONFIG", 4)
    if any(version(package) != expected for package, expected in PACKAGES.items()):
        raise Failure("CONFIG", 4)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read_bytes(path):
    from local_files import material_bytes

    return material_bytes(path)


def text_bytes(data):
    if len(data) > MAX_BYTES:
        raise Failure("LIMIT")
    if data.startswith(b"\xef\xbb\xbf"):
        raise Failure("PARSE")
    try:
        return data.decode("utf-8", errors="strict")
    except UnicodeError:
        raise Failure("PARSE") from None


def integer(token):
    if token == "-0" or len(token.lstrip("-")) > 16:
        raise Failure("PARSE")
    value = int(token)
    if abs(value) > 9007199254740991:
        raise Failure("PARSE")
    return value


def bad_number(_):
    raise Failure("PARSE")


def scalar(value):
    if any(0xD800 <= ord(char) <= 0xDFFF for char in value):
        raise Failure("PARSE")
    return value


def pairs(entries):
    result = {}
    for key, value in entries:
        if key in result:
            raise Failure("PARSE")
        result[scalar(key)] = value
    return result


# Tokens outside strings are counted before the JSON decoder allocates containers.
TOKEN = re.compile(r'"(?:[^"\\]|\\[\s\S])*"|[{}\[\],:]|[^\s{}\[\],:"]+|[^\s]')


def strict_json(data):
    source = text_bytes(data)
    depth = count = 0
    pending_string = False
    for match in TOKEN.finditer(source):
        token = match[0]
        if pending_string:
            count += token != ":"
            pending_string = False
        if token in ("{", "["):
            depth += 1
            count += 1
        elif token in ("}", "]"):
            depth -= 1
        elif token.startswith('"'):
            pending_string = True
        elif token not in (":", ","):
            count += 1
        if depth > 64 or count > 1_000_000:
            raise Failure("LIMIT")
        if depth < 0:
            raise Failure("PARSE")
    if count + pending_string > 1_000_000:
        raise Failure("LIMIT")
    try:
        result = json.loads(source, object_pairs_hook=pairs, parse_int=integer,
                            parse_float=bad_number, parse_constant=bad_number)
    except (ValueError, RecursionError):
        raise Failure("PARSE") from None
    stack = [result]
    refs = 0
    while stack:
        value = stack.pop()
        if isinstance(value, str):
            scalar(value)
        elif isinstance(value, dict):
            if isinstance(value.get("kind"), str) and value["kind"] in {
                "artifact", "attestation", "git-file", "git-commit",
            }:
                refs += 1
                if refs > MAX_ENTRIES:
                    raise Failure("LIMIT")
            for key, item in value.items():
                if isinstance(item, list):
                    limit = {"attempts": 10_000, "rows": MAX_ENTRIES, "entries": MAX_ENTRIES}.get(key)
                    if limit is not None and len(item) > limit:
                        raise Failure("LIMIT")
                stack.append(item)
        elif isinstance(value, list):
            stack.extend(value)
    return result


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True,
                      separators=(",", ":"), allow_nan=False).encode("utf-8")


def digest(value):
    return sha(canonical(value))


def only(value, fields):
    return {key: value[key] for key in fields.split() if key in value}


def without(value, *fields):
    return {key: item for key, item in value.items() if key not in fields}


def projection(kind, payload):
    return digest({"profile": "pilot-canonical-v1", "projectionType": kind, "payload": payload})


def scope_row(row):
    return only(row, "id definition overrides context applicability fixtureVariant")


def freeze_payload(run):
    payload = only(run, "runId scopeRevision activity subjectProfile scopeMode catalogFormatVersion "
                   "schemaRef definitionRef planRef pins roles policy inventory exclusions fixturePins")
    payload["rows"] = [scope_row(row) for row in run["rows"]]
    return payload


def result_digest(run):
    payload = only(run, "schemaVersion runId scopeRevision revision scopeDigest frozenRef approvalRef "
                   "rows scopeChange correctionOf")
    payload["proposedAssurance"] = only(run["finalization"],
                                       "assurance rationale qualifiedGapRowIds qualifiedGaps")
    return projection("result-v1", payload)


def candidate_digest(run):
    return projection("candidate-v1", only(run, "runId scopeRevision revision scopeDigest "
                                           "resultContentDigest reportRef"))


def decision_digest(run, decision, covered, content, revision=None):
    payload = only(run, "runId scopeRevision revision")
    if revision is not None:
        payload["revision"] = revision
    payload.update(decision=decision, coveredIds=covered, content=content)
    return projection("decision-v1", payload)


def ledger_digest(run):
    return digest(dict(run, finalization=without(run["finalization"], "ledgerDigest")))


def instant(value):
    if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}"
                        r"(?:\.[0-9]+)?(?:Z|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])", value):
        raise ValueError
    point = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if point.utcoffset() is None:
        raise ValueError
    return point


def time_key(value):
    point = instant(value)
    offset = int(point.utcoffset().total_seconds())
    seconds = point.toordinal() * 86400 + point.hour * 3600 + point.minute * 60 + point.second
    fraction = re.match(r"[0-9T:\-]+(?:\.([0-9]+))?", value)[1] or ""
    return seconds - offset, fraction.rstrip("0")


def marked_facts(data, name):
    lines = text_bytes(data).split("\n")
    lines = [line.removesuffix("\r") for line in lines]
    marker = f"<!-- inspection-{name}-facts:{VERSION} -->"
    end = f"<!-- /inspection-{name}-facts -->"
    if lines.count(marker) != 1 or lines.count(end) != 1:
        raise Failure("SCHEMA")
    if any(re.match(rf"^\s*<!--\s*/?inspection-{name}-facts", line) and line not in (marker, end)
           for line in lines):
        raise Failure("SCHEMA")
    start, stop = lines.index(marker), lines.index(end)
    start += 1
    while start < stop and not lines[start].strip():
        start += 1
    while start < stop and not lines[stop - 1].strip():
        stop -= 1
    block = lines[start:stop]
    if len(block) < 3 or block[0] != "```json" or block[-1] != "```":
        raise Failure("SCHEMA")
    return strict_json("\n".join(block[1:-1]).encode("utf-8"))


def check_local_refs(schema):
    stack = [schema]
    while stack:
        value = stack.pop()
        if isinstance(value, dict):
            for key, entry in value.items():
                if key in ("$ref", "$dynamicRef", "$recursiveRef") and not (
                    isinstance(entry, str) and entry.startswith("#")
                ):
                    raise Failure("CONFIG", 4)
                stack.append(entry)
        elif isinstance(value, list):
            stack.extend(value)


class Contract:
    def __init__(self, data):
        from jsonschema import Draft202012Validator, FormatChecker
        from referencing import Registry

        schema = strict_json(data)
        check_local_refs(schema)
        if sha(data) != SCHEMA_SHA:
            raise Failure("CONFIG", 4)
        Draft202012Validator.check_schema(schema)
        formats = FormatChecker()

        @formats.checks("date-time", raises=ValueError)
        def calendar(value):
            if not isinstance(value, str):
                return True
            instant(value)
            return True

        self.schema = schema
        self.validator = Draft202012Validator(schema, registry=Registry(), format_checker=formats)

    def check(self, value, name=None):
        validator = self.validator
        if name:
            validator = validator.evolve(schema={
                "$defs": self.schema["$defs"], "$ref": "#/$defs/" + name
            })
        return validator.is_valid(value)
