# 0051. Adopt the Chrome DevTools command-line tool as an optional debugging aid

- **Status:** Accepted
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Decision:** List `chrome-devtools-mcp@1.17.0` in the pinned-tools table and use its `chrome-devtools` command as [Browser debugging](../browser-debugging.md) describes. It is optional and never a Required Check. No host configuration file and none of its eight bundled skills are added.
- **Operations:** Console, network, Lighthouse, performance, memory and page interaction, against a local build or, read-only, the live site.
- **Boundary (`G01 §5.12.6`):** A person or agent runs it by hand. No repository script, workflow or product code calls it, so `.neutrality/profile.json` needs no adapter.
- **Rationale:** The Playwright script says whether a page passes. It does not show why a page is slow, failing or using too much memory.
- **Alternatives:**
  1. **MCP version of the same package:** Same features, but each host needs its own configuration before a session starts.
  2. **Playwright and axe-core only:** Already in use, and the fallback. They give no Lighthouse, trace or memory analysis.
- **Consequence:** A new Pin needs its own PR (`H02 §5.5.2`). To undo, remove the table row and the guide.
- **Tracking:** [Issue #358](https://github.com/Irvantri-Standards/standards-pageworks/issues/358)

## Compatibility tests

Run on 2026-12-24 in one Linux cloud session with Node 22 and Chromium. Other platforms and systems are untested.

| Case | Result |
| --- | --- |
| Available: page control, console, network, Lighthouse, trace, memory comparison, `stop` | Worked; no process left running |
| `start` fails, no settings file | The next command started the tool with Google performance lookups on |
| `start` fails, settings file present | The next command started the tool with those lookups off |
| File path outside the temporary folder, settings file present | Refused, with and without `start`; allowed when the settings file is absent |
| Chrome missing | `start` returned `0`; the next command failed with a clear error |
| Package cannot be downloaded | The command failed; the guide's fallback applies |

## Bundled-script review (`H02 §5.6.3`)

The method follows [Standards Design #68](https://github.com/Irvantri-Standards/standards-design/issues/68): read the high-risk scripts in full, scan the rest and look at every match in context. **Not every bundled script was read in full.** [Standards Design #386](https://github.com/Irvantri-Standards/standards-design/issues/386) proposes to write this method into the clause.

- **Package:** `sha256:c1d739dbc1b3345bde4085cce6d91ed4de4c77cc080d0201967eed941bd9a003`. It has no install scripts, runtime dependencies or native binaries.
- **Origin:** npm verified the registry signature and the build attestation. The attestation names the source repository's tag `chrome-devtools-mcp-v1.17.0`, commit `926947a31681253ff8630990582988e2a820ab73`.

| Scripts under `out/Default/gen/src/` | Review |
| --- | --- |
| `bin/` (4 files) | Read in full |
| `daemon/`: `chrome-devtools-cli.js`, `client.js`, `daemon.js`, `utils.js` | Read in full |
| `config/`: `ConfigLocator.js`, `ConfigParser.js`, `ConfigWatcher.js`, `ServerConfig.js` | Read in full |
| `telemetry/`: `ClearcutLogger.js`, `WatchdogClient.js`, `persistence.js`, `transformation.js`, `watchdog/ClearcutSender.js`, `watchdog/main.js` | Read in full |
| `BrowserManager.js`, `utils/check-for-updates.js`, `utils/files.js` | Read in full |
| All other first-party scripts | Scanned, every match viewed in context |
| `third_party/`: `browser.js`, `cli.js`, `index.js`, `devtools-formatter-worker.js`, `devtools-heap-snapshot-worker.js`, `lighthouse-devtools-mcp-bundle.js` (about 8.5 MB, mostly minified) | Scanned, every match viewed in context |

The scan looked for process starts, network calls, dynamic code, file deletes and writes, environment and home-folder access, and long encoded strings. It gave 479 matches; 205 of the process matches in the bundles were ordinary text matching. No long encoded strings were found, and a separate search found no signs of deliberate obfuscation.

Findings, none of them unsafe with the guide's settings:

1. **Outside services:** The first-party code contacts npm (update check), Google usage statistics and Google performance data. Usage statistics hold tool names, bucketed timings and lengths of text values, not page addresses or content.
2. **File access:** The command-line version allows any path by default. The guide's settings file limits it to the temporary folder.
3. **Unused library code:** The bundled Puppeteer code can download browsers and a Chromium script. The tool never calls it. The Google AI hooks return "Not implemented".
4. **Environment:** Starting a visible browser on Linux without `DISPLAY` searches the user's own processes for that variable only. `PUPPETEER_DANGEROUS_NO_SANDBOX=true` would turn off Chrome's sandbox; do not set it.

**Limit:** A scan can miss behavior written to avoid it. The exact Pin and digest limit that risk to this version; they do not remove it.
