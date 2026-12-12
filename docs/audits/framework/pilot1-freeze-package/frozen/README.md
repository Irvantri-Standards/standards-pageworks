# Pilot 1 frozen Ledger (awaiting Owner adoption of the trust digest)

Run `PAGEWORKS-PILOT1-200`, scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf`, decided by the Owner as Approver on 2026-12-12 (`freeze-attestation.json` records the Owner's words and time).

`--mode freeze` reports 0 diagnostics with `trust.json`, whose SHA-256 is `1e5d25f606ea6221116b3452b4f058059668f610512ae0db74943612b5da100b`. The Owner adopted `08f0c729…` earlier, which was the digest of a dry-run trust file; the final file carries the real attestation receipt, so its digest differs and the Owner must adopt this one. Until then the freeze is not established. Rebuild the material root with `tools/build.py` (loose Git objects and materials are regenerated, not committed).

Nothing here is executed, uploaded or authorized to run.
