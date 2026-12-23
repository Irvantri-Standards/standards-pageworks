# Pilot 1 Freeze Parameterized Adapter (`PN-04`)

Non-destructive, platform-neutral Python 3 stdlib adapter for the frozen Pilot 1
freeze scripts in `docs/audits/framework/pilot1-freeze-package/tools/`.

The frozen scripts and audit package remain completely unmodified. This adapter
replaces hardcoded repository and temporary paths with explicit CLI arguments:

- `--pageworks-root <dir>`: path to the `standards-pageworks` checkout
- `--design-root <dir>`: path to the `standards-design` checkout (required for `build`)
- `--out <path>`: output directory (`build`, `pin-fixtures`) or file path (`mkatt`)
- `--temp-dir <dir>`: optional existing writable directory for transient files

It also refuses `--out` targets inside `docs/audits/framework/pilot1-freeze-package/`
and writes `pin-fixtures` outputs to `--out` instead of mutating draft files in place.

## Usage

```sh
python scripts/pilot1-freeze-adapter/adapter.py pin-fixtures \
  --pageworks-root "<path/to/standards-pageworks>" \
  --out "<path/to/output-dir>"

python scripts/pilot1-freeze-adapter/adapter.py mkatt \
  --pageworks-root "<path/to/standards-pageworks>" \
  --out "<path/to/attestation.json>" \
  --decided-at "2026-12-22T00:00:00+00:00" \
  --statement "Owner attestation statement"

python scripts/pilot1-freeze-adapter/adapter.py build \
  --pageworks-root "<path/to/standards-pageworks>" \
  --design-root "<path/to/standards-design>" \
  --out "<path/to/freeze-output-dir>" \
  --temp-dir "<path/to/existing-writable-temp-dir>"
```

## Tests

```sh
python -m unittest discover -s scripts/pilot1-freeze-adapter -v
```
