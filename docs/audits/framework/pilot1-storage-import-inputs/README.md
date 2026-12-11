# Pilot 1 storage and import inputs

This proposed fixture batch for [issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200)
uses approved subject `5370befa4c5236036cdce9fa3c8fe098252de9cf` and builds on the technical
fixture bindings. The [binding register](binding-register.json) records 46 case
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

All 46 cases have exact fixture bindings. The three direct download helper cases have a proposed
[companion harness](download-harness.html) built from the approved source. Their final contexts
remain open until the harness is accepted and bound at freeze. All Ledger dispositions remain
Pending.

## Download harness capability check

Use a clean detached checkout of `5370befa4c5236036cdce9fa3c8fe098252de9cf` with its frozen
dependencies. In a temporary directory, copy the harness to `index.html`, symlink that checkout
as `subject`, and symlink this directory's `fixtures` as `fixtures`. Add `vite.config.mjs`
containing `export default {}` and run the subject checkout's Vite CLI with the temporary
directory as its build root and that explicit config. Serve the resulting `dist` on loopback
and open `/` in a clean Chromium profile.

The capability check used Node 22.24.0, Vite 8.4.1, Playwright 1.62.1 and Chromium
156.0.8078.79 at 1440 × 900 in light mode. Each click produced a single download with the
expected filename, bytes and Blob MIME type. The temporary download anchor was gone after
each click and the same object URL was revoked after about one second.

| Locator | Download | Bytes |
| --- | --- | ---: |
| `#download-blob` | `synthetic-blob.txt` | 31 |
| `#download-json` | `synthetic-workspace-backup.json` | 7,694 |
| `#download-text` | `synthetic-utf8.md` | 66 |

The observed companion build digests were
`6a4e6396873de257625c9994da9c224b880cedbd762eef39e4c9984ddd91a8e5` for `index.html`
and `3be8ada12c001ef93e4a23bf1441afa58a7b51a5fcedbd63c94c3d80d59823ad` for
`assets/index-BJCVX-Lo.js`.
