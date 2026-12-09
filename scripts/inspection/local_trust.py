"""Bounded local material resolution and externally pinned review receipts."""

import os
import re
from pathlib import Path

from inspection_core import (
    MAX_ENTRIES, SAFE_ID, URL, Failure, digest, sha, strict_json, time_key, without,
)
from local_files import material_bytes
from local_git import Objects

REF_KINDS = {"artifact", "attestation", "git-file", "git-commit"}
MUTABLE = {"main", "master", "head", "latest", "unassigned", "tbd", "placeholder"}
SHA = re.compile(r"[0-9a-f]{64}")


def relative(value):
    if (not isinstance(value, str) or ":" in value or "\\" in value
            or any(ord(char) < 32 for char in value)
            or any(part in ("", ".", "..") for part in value.split("/"))):
        raise Failure("IDENTITY")
    return value.split("/")


def safe_reference(ref):
    for field in ("namespace", "revision", "objectId", "label"):
        value = ref.get(field, "")
        if URL.search(value) or any(ord(char) < 32 for char in value):
            raise Failure("IDENTITY")
        if field != "label" and (":" in value or "@" in value or "\\" in value):
            raise Failure("IDENTITY")
    if ref["revision"].lower() in MUTABLE or ref["revision"].lower().startswith("refs/"):
        raise Failure("IDENTITY")
    if ref["kind"].startswith("git-") and ref["revision"] != ref["commit"]:
        raise Failure("IDENTITY")
    if ref["kind"] == "git-file":
        relative(ref["path"])


def identity(ref):
    return digest(without(ref, "label"))


def references(value):
    stack = [value]
    while stack:
        entry = stack.pop()
        if isinstance(entry, dict):
            if isinstance(entry.get("kind"), str) and entry["kind"] in REF_KINDS:
                yield entry
            else:
                stack.extend(entry.values())
        elif isinstance(entry, list):
            stack.extend(entry)


class Resolver:
    def __init__(self, contract, root, config_bytes, trust_bytes, trust_sha):
        self.contract = contract
        self.root = root
        self.entries = {}
        self.git_objects = {}
        self.cache = {}
        self.receipts = {}
        self.history = {}
        self.paths = set()
        self.trusted = False
        if config_bytes is not None:
            configuration = strict_json(config_bytes)
            self.entries = self.load_entries(configuration)
        if trust_bytes is not None and trust_sha is not None and sha(trust_bytes) != trust_sha:
            raise Failure("AUTHORITY")
        if trust_bytes is not None and trust_sha is not None:
            self.load_trust(strict_json(trust_bytes))

    def load_entries(self, configuration):
        if (not isinstance(configuration, dict) or "entries" not in configuration
                or set(configuration) - {"entries", "gitObjects"}
                or not isinstance(configuration["entries"], list)):
            raise Failure("CONFIG", 4)
        objects = configuration.get("gitObjects", {})
        if not isinstance(objects, dict):
            raise Failure("CONFIG", 4)
        for namespace, location in objects.items():
            self.git_objects[namespace] = Path(self.root).joinpath(*relative(location))
        if len(configuration["entries"]) > MAX_ENTRIES:
            raise Failure("LIMIT")
        result = {}
        for entry in configuration["entries"]:
            if (not isinstance(entry, dict) or set(entry) != {"identity", "relativePath", "proofRefs"}
                    or not self.contract.check(entry["identity"], "v2Reference")
                    or not isinstance(entry["proofRefs"], list)
                    or any(not isinstance(item, str) or not SAFE_ID.fullmatch(item)
                           for item in entry["proofRefs"])):
                raise Failure("CONFIG", 4)
            safe_reference(entry["identity"])
            parts = relative(entry["relativePath"])
            self.paths.add(Path(os.path.abspath(Path(self.root).joinpath(*parts))))
            key = identity(entry["identity"])
            if key in result or len(set(entry["proofRefs"])) != len(entry["proofRefs"]):
                raise Failure("IDENTITY")
            result[key] = entry
        return result

    def load_trust(self, document):
        # The digest must come from the separate, Owner-approved bootstrap.
        if (not isinstance(document, dict)
                or set(document) != {"process", "verifiers", "receipts", "history"}
                or not isinstance(document["process"], str) or not SAFE_ID.fullmatch(document["process"])
                or any(not isinstance(document[key], list) for key in ("verifiers", "receipts", "history"))):
            raise Failure("CONFIG", 4)
        verifiers = {}
        for verifier in document["verifiers"]:
            if (not isinstance(verifier, dict)
                    or set(verifier) != {"id", "method", "from", "until"}
                    or any(not isinstance(value, str) for value in verifier.values())
                    or verifier["id"] in verifiers or not verifier["method"]):
                raise Failure("CONFIG", 4)
            if time_key(verifier["from"]) > time_key(verifier["until"]):
                raise Failure("CONFIG", 4)
            verifiers[verifier["id"]] = verifier

        for receipt in document["receipts"]:
            if (not isinstance(receipt, dict)
                    or set(receipt) != {"id", "verifier", "principal", "time", "identityDigest",
                                        "byteDigest", "checks", "binding"}
                    or any(not isinstance(receipt[key], str)
                           for key in receipt if key != "checks")
                    or any(not SHA.fullmatch(receipt[key])
                           for key in ("identityDigest", "byteDigest", "binding"))
                    or not isinstance(receipt["checks"], list)
                    or any(not isinstance(check, str) for check in receipt["checks"])
                    or receipt["id"] in self.receipts):
                raise Failure("CONFIG", 4)
            verifier = verifiers.get(receipt["verifier"])
            time = time_key(receipt["time"])
            if (not verifier or not time_key(verifier["from"]) <= time <= time_key(verifier["until"])
                    or receipt["principal"] == receipt["verifier"]):
                raise Failure("AUTHORITY")
            self.receipts[receipt["id"]] = receipt

        for entry in document["history"]:
            if (not isinstance(entry, dict)
                    or set(entry) != {"runId", "scopeRevision", "workingHead", "finalizedHead"}
                    or not isinstance(entry["runId"], str)
                    or type(entry["scopeRevision"]) is not int or entry["scopeRevision"] < 1
                    or any(value is not None and not self.contract.check(value, "v2ByteReference")
                           for value in (entry["workingHead"], entry["finalizedHead"]))):
                raise Failure("CONFIG", 4)
            key = (entry["runId"], entry["scopeRevision"])
            if key in self.history:
                raise Failure("HISTORY")
            self.history[key] = entry
        self.trusted = True

    def material(self, ref):
        safe_reference(ref)
        key = identity(ref)
        if key in self.cache:
            return self.cache[key]
        entry = self.entries.get(key)
        if entry is None:
            raise Failure("IDENTITY", 3)
        parts = relative(entry["relativePath"])
        try:
            data = material_bytes(Path(self.root).joinpath(*parts))
        except (FileNotFoundError, PermissionError):
            raise Failure("IDENTITY", 3) from None
        except OSError:
            raise Failure("IDENTITY") from None
        if "sha256" in ref and sha(data) != ref["sha256"]:
            raise Failure("IDENTITY")
        if ref["kind"] == "git-file" and ref["namespace"] in self.git_objects:
            objects = Objects(self.git_objects[ref["namespace"]], ref["commit"])
            if objects.file(relative(ref["path"])) != data:
                raise Failure("IDENTITY")
        # A Git commit entry must contain the raw commit object payload.
        if ref["kind"] == "git-commit":
            import hashlib

            header = f"commit {len(data)}\0".encode("ascii")
            algorithm = "sha1" if len(ref["commit"]) == 40 else "sha256"
            if hashlib.new(algorithm, header + data).hexdigest() != ref["commit"]:
                raise Failure("IDENTITY")
        # Keep metadata for resolution; cap cached byte content to small inputs.
        if len(data) <= 4096 and len(self.cache) < 4096:
            self.cache[key] = data
        return data

    def subject_paths(self, ref):
        objects = self.git_objects.get(ref["namespace"])
        if objects is None:
            raise Failure("IDENTITY", 3)
        return Objects(objects, ref["commit"]).paths()

    def verify(self, ref, checks, binding, *, principal=None, decided_at=None):
        data = self.material(ref)
        key = identity(ref)
        expected_digest = sha(data)
        checks = set(checks) | {"immutable"}
        if ref["kind"] == "git-file" and ref["namespace"] not in self.git_objects:
            checks.add("git-object-path")
        for proof in self.entries[key]["proofRefs"]:
            receipt = self.receipts.get(proof)
            if receipt is None:
                continue
            if receipt["identityDigest"] != key or receipt["byteDigest"] != expected_digest:
                raise Failure("IDENTITY")
            if (receipt["binding"] == binding and checks <= set(receipt["checks"])
                    and (principal is None or receipt["principal"] == principal)
                    and (decided_at is None or time_key(receipt["time"]) >= time_key(decided_at))):
                return data
        raise Failure("AUTHORITY", 3)
