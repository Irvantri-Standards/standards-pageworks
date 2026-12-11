# Pilot 1 draft fixture catalog for independent review

[Issue #200](https://github.com/Irvantri-Standards/standards-pageworks/issues/200) tracks the
targeted inspection. The [draft fixture catalog](draft-fixture-catalog.json) is the proposed
repository reference for 16 candidate inputs. It records exact byte lengths and SHA-256
digests, the approved subject commit, and the expected content and definition bindings.
The repository record is ready for independent review and Owner acceptance. The full
inspection fixture catalog will be bound into the approved Plan at freeze.

## Independent verification

1. Retrieve this catalog from the exact PR head on GitHub and record that commit. Retrieve
   the fixture archive through the restricted evidence route. Inspect the member list
   before extracting into an empty scratch directory. Treat the archive's embedded
   checksum list as supplemental transfer information.
2. From the extracted directory, verify the 16 bytestrings against the GitHub catalog:

   ```sh
   jq -r '.files[] | "\(.sha256)  \(.name)"' /path/to/git-review/draft-fixture-catalog.json | sha256sum -c -
   ```

3. Open all 16 fixtures. Check that they contain synthetic text and identifiers, that the
   intended input matches `expectedContent`, and that the paired controls modify the
   intended field or section. For the six Markdown files, inspect each heading and body
   and confirm that the set covers folios 1 through 6. Use the pinned reproduction
   procedure below to check the exact inputs separately from the archive.
4. Record the GitHub commit, the catalog SHA-256, file-by-file digest and content
   disposition, inaccessible or mismatched files, and any definition-binding concerns.
   Record Owner acceptance against that exact revision before carrying the fixture pins
   into the frozen Plan.

## Reproduction from the approved subject

For each JSON case, take a fresh deep copy of `items[0].draft` from the pinned Workspace
round-trip bundle. Select the first prose section other than Opening, set `activeId` to
that section's ID, and initialize its body to `Synthetic prose for Pilot 1 preflight
controls.` on one line. Apply only the following case-specific changes.

| Pair | Trigger | Control |
| --- | --- | --- |
| Cover status | Set `cover["cov-status"]` to `Synthetic unknown status`. | Set it to `Draft`. |
| Approved release version | Set status to `Approved` and `cover["cov-version"]` to `v0.2.0`. | Keep `Approved` and use `v1.0.0`. |
| Empty prose | Clear all prose bodies. | Clear all prose bodies, then set Opening to `Synthetic Opening control.`. |
| Missing table source | Replace the selected chapter body with the table below, using `1` for `VALUE` and omitting its Source line. | Include the Source line. |
| Blank table cell | Use the same table with an empty `VALUE` and include the Source line. | Use an em dash for `VALUE` and include the Source line. |

Construct the chapter body by joining these lines with LF and no trailing newline. Retain
the spaces around the value even when it is empty.

```text
Table: Synthetic coverage target
| Key | Value |
| --- | --- |
| A | VALUE |
Source: Synthetic Pilot 1 fixture
```

Serialize the complete draft in its original key order with `JSON.stringify(draft, null, 2)`
and append one LF. For Markdown, use the pinned T4 fixture text with the names recorded in
the catalog. Each file contains a heading, a blank line, and a body line. For example, fixture
1 is `# T4 Synthetic Folio 1\n\nSynthetic regression fixture 1.\n`, with actual LF bytes in
place of the escapes.

The five trigger and control pairs are intended to isolate the named preflight issue in
the Cover or Chapter 1. Other notices in the base Document are outside the paired fixture
check. Future browser and PDF inspection outcomes belong in the execution ledger.
