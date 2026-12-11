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

All 46 cases have exact fixture bindings. The three direct download helper cases use draft
contexts for the proposed [companion harness](download-harness.html) built from the approved
source. Acceptance of that harness and its pinned build assets remains a freeze decision.

## Keyboard and offline runtime inputs

Use the exact [browser inputs](browser-runtime-inputs.json) and the pinned Workspace round-trip
fixture. For each keyboard case, use a fresh context with the declared viewport and theme. Seed
the empty array for Workspace and the bundle's `items` for either editor before the first
navigation. Open the recorded route and start with document focus on `body`. For the visibility
check, observe the first relevant Tab stop. For the activation check, press Enter on the skip
link and record the resulting focus target. Keep qualification of the actual focus behavior for
execution.

For the four C04 cases, serve the pinned build from an isolated loopback origin, seed the same
Workspace bundle once, and warm the Document route before simulating network changes. Verify
the registered service worker and named cache, reload the warm route offline, and use Document
properties followed by Edit Cover metadata for the synthetic title edit. After reconnect, compare
the fresh build manifest and the saved title. A capability check observed all three route mounts,
the active worker and named cache, and the title surviving offline reload and reconnect. The
cache-update case still needs an approved second build with a distinct manifest identity.

## Document cover preflight inputs

Use the [paired cover inputs](cover-preflight-inputs.json) with the pinned Document from the
Workspace round-trip fixture. Apply the control overrides once, then apply only the selected
field and value to a separate copy for each trigger. Call `runDocumentPreflight` with the original
sections, distribution and revision rows and the declared export flags. Compare the `cover`
section, field ID, emitted rule tag and message fragment for each pair. The capability check
verified ten engine recipes and thirteen trigger variants. Panel cases retain their separate
browser requirements. All Ledger dispositions remain Pending.

For the twelve length checks and three waiver checks, apply the
[cover boundary recipe](cover-boundary-inputs.json) after the cover control overrides. For each
length case, generate the repeated character or use the supplied values at the exact maximum
and one character above it. Compare the E01 §5.5.4 issue for that field. For waiver cases, keep
the synthetic waiver enabled and substitute the listed field values one by one. Compare the
E02 §5.3.5 issue for the target field and message. Keep the paired control for each comparison.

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
