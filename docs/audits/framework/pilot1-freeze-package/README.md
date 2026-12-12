# Pilot 1 freeze package (not frozen)

This folder holds what the freeze needs beyond the draft Ledger, Plan and Catalog, for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200).

- `roles/` records the Owner's written process assertion (`owner-bootstrap-process`, 2026-12-12, ADR 0030) as the authority and capability record for each role. They are Owner process records, not independent third-party receipts.
- `fixtures/` holds the 16 synthetic fixtures that were pinned by digest but never committed, plus the `populated`, `figures` and `storage` fixture definitions that eight rows referenced without a pin.
- `tools/build.py` assembles the resolver, loose Git objects, trust file and frozen Ledger from the committed draft. `tools/mkatt.py` writes the attestation facts for the Owner's decision. `tools/pin_fixtures_and_contexts.py` pinned the three fixtures and regenerated `policy.allowedContextDigests`, which had gone stale as rows were bound (207 current context digests were missing, 188 stale ones remained).

On the committed draft, `--mode freeze` reports 0 diagnostics with a test attestation, so Owner-as-process is accepted by the validator. The test attestation is not an Owner decision and is not committed. Nothing is frozen, executed or uploaded; the real attestation and the trust digest are the Owner's acts.
