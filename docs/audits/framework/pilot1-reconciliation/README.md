# Pilot 1 catalog corrections for review

[Issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) tracks the
first proposed execution tranche. [PR #198](https://github.com/Irvantri-Standards/standards-pageworks/pull/198)
merged the applicability review for 3,047 rows. The original plan, manifest, and 30 amendment
files record decisions against the exact catalog supplied to that review.

## Catalog input and patch

Apply [the RFC 6902 patch](catalog.patch.json) to a scratch copy of
`docs/audits/framework/coverage-definitions.json` from commit
`c269d6371c45c565cb010bbe31e9452d3be36bc3`.
Verify the input SHA-256
`45b87cb7354a2ddeaa2b2204790b2826ff947ff7de0bc68d4f88a76fb521a8d5`
before applying any operation. The patch tests original IDs and values so it fails if a target
has moved or changed. It updates 77 active definitions and preserves the order and identity of
all 3,416 definitions, their applicability review history, and all 27 baseline finding references.

The result remains a planning-format catalog for review. The execution validator applies a
fixed SHA gate to 0.1.0-pilot catalogs. Materialize the accepted corrections in the 0.2.0-pilot
catalog when the Owner approves the exact run pins, scope, roles, and evidence rules. Resolve
current immutable criterion, inventory, and fixture references then. Review the 77 changed
definitions against the selected subject before carrying their applicability decisions forward.

## Corrections for review

- Cite D03 §5.2.5 for the Deprecated listbox option. Use F02/F04/F07 for the original containment,
  desktop structured-panel layout, and counter clipping comparisons. Preserve D03 §5.3.3 for
  the separate compact table reflow checks and the target-size clauses for interactive controls.
- Use the 768–1023 CSS px drawer branch for desktop density measurements of the Close actions.
  Test keyboard reachability around the 479/480 px sticky Import boundary under D04 §5.2.1.
  The Pageworks layout supplies the breakpoint.
- Map Document section checks to the mounted Workbench Preflight panel and the editor shortcut
  to inline Omnisearch. Keep source reachability rows for the retained component exports.
  Verify the Chapter Actions divider through menu focus behavior and use the workbench rail
  rows for actual resizing.
- Use the Pageworks copy and tone sources for mixed-library and Deck status cases. Inspect compact
  header badges at 640 CSS px where they are visible. Ground the Approved-version and nonempty
  prose guards in preflight source. Record the emitted E05 §5.5 diagnostic separately from the
  governing table criteria in E05 §§5.4.5–5.4.6.
- Use the shipped font license and icon declarations for the asset checks. Check persisted and
  selected Folio counts independently. Exercise the actual Chapter Actions movement labels.
- Keep the original applicability decisions and their source rationale in the merged manifest.
  Folio Rename, absent compact Pin and Deck Figure Manager branches, nonadjacent pairs, and CSS
  rules without the named property retain their original no-target decisions. The Chapter Actions
  divider has a revised criterion and needs renewed applicability review.

## Carrying decisions into the executable catalog

Use the reviewed patch against its bound catalog, then compare the selected subject tree
with the proposed inventory. Preserve definition IDs, retired-to-successor links, and all
baseline finding references. Carry forward an applicability decision only where the reviewed
definition, subject, and fixture still support its rationale. The 77 revised definitions
need a fresh applicability check against the selected subject. Preserve the earlier
not-applicable decision for the divider resize case in the merged history and review the
replacement static-divider criterion separately.

The executable catalog and Plan must agree on the subject reference. The Plan also needs
the approved build, fixture pins, scope and mandatory cases, named principals, and evidence
rules from issue #200 and the policy record in #173. Until those inputs are approved, the
replayed catalog can be checked for structure and traceability.

The [draft fixture review procedure](fixture-review.md) covers the separately pinned
preflight pairs and six-folio Workspace seed.

## Workspace round-trip fixture

[workspace-roundtrip.pageworks.json](workspace-roundtrip.pageworks.json) contains two synthetic
folios and a local SVG asset used by the Document. Its SHA-256 is
`cddfae56f9ec3695eeaca3d8992a27be152d42f0c732c27635bd0224fa55b1af`.
The fixture defines the initial import into a disposable profile for `C02-import/json-round-trip`.
The saved Document and Deck have distinct IDs, text markers, and folio types. Export Workspace
JSON, import it into a second disposable profile, and verify that the Figure resolves to the
bundled asset. The existing metadata-only sample supplies the zero-folio, explicit-error case.

The source verification imported both folios, preserved the identified content and pointing
reference, resolved the SVG, and reported an error for the metadata-only fixture. Browser
round-trip evidence belongs to the approved run.
