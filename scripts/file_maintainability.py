"""Report file maintainability findings for a Git range or tracked inventory."""

import argparse
import json
import subprocess
from fnmatch import fnmatchcase
from pathlib import Path, PurePosixPath

SOURCE = {".c", ".cpp", ".css", ".go", ".html", ".js", ".jsx", ".mjs", ".py", ".rs",
          ".sh", ".sql", ".ts", ".tsx", ".vue"}


def git(*args):
    return subprocess.check_output(["git", *args])


def matches(path, patterns):
    return any(fnmatchcase(path, pattern) for pattern in patterns)


def role_for(path, policy):
    for role, patterns in policy["paths"].items():
        if matches(path, patterns):
            return role
    file = PurePosixPath(path)
    name = file.name.lower()
    suffix = file.suffix.lower()
    if name == "agents.md":
        return "agent instructions"
    if name == "readme.md":
        return "README"
    if "index" in name and suffix == ".md":
        return "register"
    if name in ("architecture.md", "design.md"):
        return "architecture or design"
    if suffix in SOURCE:
        if "/tests/" in f"/{path}/" or name.startswith("test_") or ".test." in name or ".spec." in name:
            return "test"
        if suffix in {".jsx", ".tsx", ".vue"}:
            return "UI component"
        return "source"
    return "text"


def measure(path, data, policy):
    for reason, patterns in policy["exclusions"].items():
        if matches(path, patterns):
            severity = "generated" if reason == "generated" else "excluded"
            return {"path": path, "role": reason, "bytes": len(data), "severity": severity}
    try:
        decoded = data.decode("utf-8")
        if "\0" in decoded:
            return None
    except UnicodeDecodeError:
        return None
    lines = data.count(b"\n") + bool(data and not data.endswith(b"\n"))
    role = role_for(path, policy)
    preferred, review = policy["lines"].get(role, (float("inf"), float("inf")))
    warning_bytes, review_bytes, critical_bytes = policy["bytes"]
    size = len(data)
    severity = "normal"
    if lines > preferred or size >= warning_bytes:
        severity = "warning"
    if lines > review or size >= review_bytes:
        severity = "review"
    if size > critical_bytes:
        severity = "critical"
    return {"path": path, "role": role, "lines": lines, "bytes": size, "severity": severity}


def changed_paths(base, head):
    fields = git("diff", "--name-status", "-z", "--find-renames", "--diff-filter=ACMRT",
                 base, head, "--").decode("utf-8", "surrogateescape").split("\0")
    i = 0
    while fields[i]:
        status, path = fields[i:i + 2]
        i += 2
        if status.startswith("R"):
            yield path, fields[i]
            i += 1
        else:
            yield (None if status.startswith("A") else path), path


def inventory(policy):
    paths = git("ls-files", "-z").decode("utf-8", "surrogateescape").split("\0")
    for name in paths:
        path = Path(name)
        if name and not path.is_symlink() and path.is_file():
            finding = measure(name, path.read_bytes(), policy)
            if finding and finding["severity"] in ("review", "critical", "generated"):
                yield finding


def review(base, head, policy):
    base = git("merge-base", base, head).decode().strip()
    for old_path, path in changed_paths(base, head):
        finding = measure(path, git("show", f"{head}:{path}"), policy)
        if not finding or finding["severity"] == "excluded":
            continue
        old = measure(old_path, git("show", f"{base}:{old_path}"), policy) if old_path else None
        old = old or {}
        severity = finding["severity"]
        if severity == "normal" and old.get("severity") not in ("review", "critical"):
            continue
        if severity in ("normal", "warning") and old.get("severity") in ("review", "critical"):
            action = "Retire resolved excess"
        elif severity == "generated":
            action = "Review generated size separately"
        elif severity == "critical":
            action = "Record rationale, owner and follow-up"
        elif severity == "review":
            action = "Review organization and size"
        else:
            action = "Review readability during normal review"
        finding.update(old_path=old_path, previous_severity=old.get("severity"),
                       byte_delta=finding["bytes"] - old.get("bytes", 0), action=action)
        if "lines" in finding:
            finding["line_delta"] = finding["lines"] - old.get("lines", 0)
        yield finding


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--inventory", action="store_true")
    mode.add_argument("--base")
    parser.add_argument("--head", default="HEAD")
    parser.add_argument("--policy", type=Path, default=Path(__file__).with_name("file-maintainability.json"))
    args = parser.parse_args()
    policy = json.loads(args.policy.read_text(encoding="utf-8"))
    try:
        results = list(inventory(policy) if args.inventory else review(args.base, args.head, policy))
    except subprocess.CalledProcessError as exc:
        parser.exit(2, f"File maintainability comparison unavailable: {exc}\n")
    print(json.dumps(results, indent=2, sort_keys=True))


if __name__ == "__main__":
    main()
