# Pilot 1 storage and import inputs

This proposed fixture batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200)
uses approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` and builds on the technical
fixture bindings in PR #205. The [binding register](binding-register.json) records 46 case
procedures, the exact input files, their SHA-256 digests, and the remaining context fields.

The new corpus contains synthetic raw and wrapped draft exports, plain text, Markdown, a local
figure reference, benign HTML, malformed JSON and an unsupported CSV. The
[storage data](fixtures/storage-inputs.json) includes same-code Document and Deck pairs with
different IDs, a legacy Contents label, corrupt input text, quota fault settings, a safe asset map,
and fixed values for storage helpers. The existing Workspace round-trip input and metadata-only
rejection control retain their committed byte pins.

Use a fresh disposable profile for each browser case and seed storage before any injected write
fault. Restore any intercepted Storage operations and dispose of the profile during cleanup.
The two reload cases open the exact Document and Deck IDs before the edit. Separate helpers take
the fixed arguments in the binding register. Pin the builder or harness before treating any
temporary runtime configuration as final.

All 46 cases have exact fixture bindings. The three direct download helper cases still need
their browser harness route and locator. They have exact Blob, JSON and UTF-8 input bytes as
well as expected filenames and MIME types. Keep those cases Pending along with the rest of the
Ledger. The source and isolated browser capability checks help verify the fixtures.
They do not establish formal inspection outcomes.
