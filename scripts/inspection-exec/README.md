# Inspection execution prototype

Prototype for [#245](https://github.com/Irvantri-Standards/standards-pageworks/issues/245): reproducible execution of **future** automated inspection rows on any platform. It does not migrate or touch Pilot 1 ([#200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200)); nothing here reads or writes `docs/audits/`. See [ADR 0036](../../docs/adr/0036-inspection-execution-prototype.md).

Separate steps:

1. **Authorization** is a named human decision recorded elsewhere (an issue comment). The request cites it and carries `authorization.batch_sha256`, the SHA-256 of the canonical JSON of `{subject_sha, scope_sha256, trust_sha256, batch_id, rows}`. This tool never creates or infers an authorization.
2. **Execution** (this tool) validates, then runs fixed executors and writes `raw/<row>.json` and `manifest.json`.
3. **Acceptance** is not implemented. The manifest has `accepted: false` and `dispositions: null`.

## Request

```json
{
  "schema_version": "1.0.0",
  "run_id": "run-2027-01",
  "batch_id": "batch-1",
  "subject_sha": "<40-hex commit on main>",
  "scope_file": "path/to/scope.json", "scope_sha256": "<64-hex>",
  "trust_file": "path/to/trust.json", "trust_sha256": "<64-hex>",
  "toolchain": { "node": "22.23.5", "bun": "1.4.5" },
  "rows": [{ "row_id": "R-001", "executor": "unit-tests" }],
  "authorization": { "principal": "Repository Owner", "reference": "https://github.com/...#issuecomment-...", "batch_sha256": "<64-hex>" }
}
```

Validation fails unless the checked-out commit equals `subject_sha`, both file digests match, the running Node and Bun versions equal `toolchain`, every row names a known executor (`unit-tests`, `static-checks`; a request cannot supply a command), the batch digest matches, and the working tree is clean. Executors that could produce sensitive evidence are refused in this public-repository prototype; sensitive rows need the storage decision in [#172](https://github.com/Irvantri-Standards/standards-pageworks/issues/172).

```sh
node scripts/inspection-exec/run.mjs validate --request request.json
node scripts/inspection-exec/run.mjs execute  --request request.json --out /path/outside/docs/audits
node --test scripts/inspection-exec/run.test.mjs
```

The workflow `.github/workflows/inspection-exec.yml` does the same on a pinned subject checkout with read-only permissions and uploads the evidence for 30 days (GitHub gives no retention guarantee).
