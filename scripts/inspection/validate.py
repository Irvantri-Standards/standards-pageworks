"""Validate an explicitly supplied inspection bundle without network access."""

import argparse
import sys
from importlib.metadata import PackageNotFoundError
from pathlib import Path

from inspection_core import (
    VERSION, Contract, Diagnostics, Failure, canonical, read_bytes, runtime, sha, strict_json,
)
from local_trust import SHA, Resolver
from semantics import Inspection


class Arguments(argparse.ArgumentParser):
    def error(self, _message):
        raise Failure("CONFIG", 4)


def arguments(render=False):
    parser = Arguments(description=__doc__)
    parser.add_argument("--mode", choices=("draft", "freeze", "finalized"), required=True)
    for name in ("schema", "catalog", "ledger"):
        parser.add_argument("--" + name, type=Path, required=True)
    parser.add_argument("--root", type=Path)
    parser.add_argument("--resolver", type=Path)
    parser.add_argument("--trust", type=Path)
    parser.add_argument("--trust-sha256")
    if render:
        parser.add_argument("--output", type=Path)
    return parser


def inputs(args):
    return [path for path in (args.schema, args.catalog, args.ledger, args.resolver, args.trust)
            if path is not None]


def check(args):
    diagnostics = Diagnostics(args.mode)
    inspection = None
    try:
        runtime()
        if ((args.resolver is None) != (args.root is None)
                or (args.trust_sha256 is not None and (
                    args.trust is None or not SHA.fullmatch(args.trust_sha256)
                ))):
            raise Failure("CONFIG", 4)
        schema_bytes = read_bytes(args.schema)
        contract = Contract(schema_bytes)
        run_bytes = read_bytes(args.ledger)
        run = strict_json(run_bytes)
        catalog_bytes = read_bytes(args.catalog)
        catalog = strict_json(catalog_bytes)
        for value, kind, pointer, versions in (
            (run, "run", "", {VERSION}),
            (catalog, "definitions", "/definitionRef", {VERSION, "0.1.0-pilot"}),
        ):
            if not isinstance(value, dict):
                diagnostics.add("SCHEMA", pointer)
                continue
            if value.get("kind") != kind:
                diagnostics.add("SCHEMA", pointer)
            elif not isinstance(value.get("schemaVersion"), str) or value["schemaVersion"] not in versions:
                diagnostics.add("VERSION", pointer)
            elif not contract.check(value):
                diagnostics.add("SCHEMA", pointer)
        if diagnostics.code:
            return diagnostics, None
        resolver = Resolver(contract, args.root,
                            read_bytes(args.resolver) if args.resolver else None,
                            read_bytes(args.trust) if args.trust else None, args.trust_sha256)
        inspection = Inspection(diagnostics, contract, resolver, run, catalog,
                                sha(schema_bytes), sha(catalog_bytes))
        inspection.record_links(sha(run_bytes), run)
        inspection.verify()
    except Failure as error:
        diagnostics.failure(error)
    except (OSError, ImportError, PackageNotFoundError, AttributeError, NotImplementedError):
        diagnostics.add("CONFIG", code=4)
    except ValueError:
        diagnostics.add("CONFIG", code=4)
    return diagnostics, inspection


def emit(diagnostics, stream):
    stream.buffer.write(canonical(diagnostics.document()) + b"\n")


def main(argv=None):
    try:
        args = arguments().parse_args(argv)
        diagnostics, _ = check(args)
    except Failure as error:
        diagnostics = Diagnostics(None)
        diagnostics.failure(error)
    emit(diagnostics, sys.stdout)
    return diagnostics.code


if __name__ == "__main__":
    sys.exit(main())
