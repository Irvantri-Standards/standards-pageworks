# Pilot 1 Targeted Re-Run (`PAGEWORKS-PILOT1-RERUN-10`)

Independent, Owner-authorized targeted re-run of the `10` Pilot 1 `Fail` rows against pinned post-fix `main` commit `9152a50bf677cff0d19a719b69946ec4f17f0723` (issue [#310](https://github.com/Irvantri-Standards/standards-pageworks/issues/310), `Refs #200`).

- **Owner authorization:** Repository Owner, Antigravity working session (`2026-12-16 21:16:54+08:00` / `2026-12-16T13:16:54Z`): *"Approved. Proceed with your recommendations."*
- **Executing platform & independence (`G03 §5.7.5`):** `Antigravity`. All five remediation PRs (`#266`, `#268`, `#269`, `#270`, `#280`) were authored by `Claude (Code / Web)`; `Antigravity` authored none of them and executes this re-run independently to provide objective closure evidence for Repository Owner (`Approver`) confirmation (`G03 §5.11.1`).
- **Pilot 1 preservation (`OWNER-DECISIONS.md`, `ADR 0041` Decision 5):** Pilot 1 (`PAGEWORKS-PILOT1-200`) frozen subject `5370befa4c5236036cdce9fa3c8fe098252de9cf`, `ledger-frozen.json`, scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf`, and all `10` Pilot 1 `Fail` outcomes stand untouched.

## Pinned Subject & Verified Toolchain

- **Subject commit:** `9152a50bf677cff0d19a719b69946ec4f17f0723` (detached worktree outside repository)
- **Pre-run subject gate:** `bun run check` (`tsc --noEmit`, `280 / 280` unit tests, `vite build`, `check-static.mjs --check-dist`, entry JS `137.6 kB` gzipped) — **PASS**
- **Build manifest (`dist/build-info.json`):** `shortSha: "9152a50"`, `builtAt: "2026-12-16T13:21:41.605Z"`, `sha256: 10541204a8706a47ca03c9c86f3204b44ab58d470c6963bc50aefc22d4b0810c`
- **Toolchain (`ADR 0026 E5` disclosure):** Windows x64 (`win32 x64`), verified `Node v22.24.0`, pinned `bun@1.4.5`, locked `tsx 4.23.15`, headless Chrome `159.0.8154.58` via `playwright-core`
- **Executed at:** `2026-12-16T13:22:45.186Z` · **Page errors:** `0`

## Results (`10 / 10 Pass`, `0 Fail`)

| Row ID | Finding ID | Closed Issue / Fix PR | Pilot 1 (`5370befa`) | Re-Run (`9152a50`) | Measured Result |
| :--- | :--- | :--- | :---: | :---: | :--- |
| `R01-F03/gutter` | `PW-INSP-20261207-F03` | `#229` / `#269` (`a037c94`) | Fail | **Pass** | Inside viewport & all clipping ancestors at `320`, `390`, `639` (`x=16`), and `640` (`x=4`) px; Enter opens menu (`aria-expanded="true"`, `menu=1`) at all 4 widths |
| `R01-O03/skip` | `PW-INSP-20261207-O03` | `#230` / `#268` (`580a7c2`) | Fail | **Pass** | First Tab stop is skip link in Document & Deck; Enter focuses `main#writing-surface` (`insideMain=true`) and preserves route hash in both hosts |
| `S01-skip/document-activate` | `PW-INSP-20261207-O03` | `#230` / `#268` (`580a7c2`) | Fail | **Pass** | Document skip link revealed (`outline: solid 2px`, `:focus-visible`); Enter moves focus to `MAIN#writing-surface` (`hash: #doc/pilot1-roundtrip-document`) |
| `S01-skip/deck-visible` | `PW-INSP-20261207-O03` | `#230` / `#268` (`580a7c2`) | Fail | **Pass** | Deck skip link present in DOM; first Tab reveals `Skip to writing surface` (`visible=true`, `focusVisible=true`, `outline: solid 2px`) |
| `S01-skip/deck-activate` | `PW-INSP-20261207-O03` | `#230` / `#268` (`580a7c2`) | Fail | **Pass** | Enter on Deck skip link moves focus to `MAIN#writing-surface` (`insideMain=true`, `hash: #deck/pilot1-roundtrip-deck`) |
| `S07-primitives/deck-status-select` | `PW-INSP-20261207-S07` | `#248` / `#270` (`f3f1b87`) | Fail | **Pass** | `1440×900`: open `true`, select `1/1` (`Draft` → `In Review`), escape `true`; `390×844`: open `true`, select `5/5` (`Draft` → `In Review`), escape `true` |
| `X01-rule/signoff-engine` | `PW-INSP-20261207-X01-SIGNOFF` | `#255` / `#266` (`eedb665`) | Fail | **Pass** | Both missing-Name and missing-Role triggers emit `ch3:E05 §5.5.7|Sign-off block entry must specify both Name and Role.`; paired control clean |
| `X01-rule/signoff-panel` | `PW-INSP-20261207-X01-SIGNOFF` | `#255` / `#266` (`eedb665`) | Fail | **Pass** | Live Preflight panel renders message and `E05 §5.5.7` for both triggers; paired control clean |
| `X01-rule/table-source-engine` | `PW-INSP-20261207-X01-TABLE` | `#275` / `#280` (`5c9a992`) | Fail | **Pass** | Frozen trigger fixture emits `ch1:E05 §5.4.6|Table 1 is missing a Source: line underneath.`; paired control clean |
| `X01-rule/table-empty-cell-engine` | `PW-INSP-20261207-X01-TABLE` | `#275` / `#280` (`5c9a992`) | Fail | **Pass** | Frozen trigger fixture emits `ch1:E05 §5.4.5|Table 1 row 1, column 2 is blank (use "—" if not applicable).`; paired control clean |

## Artifacts & SHA-256 Digests (Synthetic Only)

- [probe-rerun-10.mjs](probe-rerun-10.mjs) — `29,877` bytes · `sha256: c73ddb7c633f8076ed7fc34a560226947a04d7ee823b61ceca0fe02be6d5a596`
- [rerun-10-probe-output.json](rerun-10-probe-output.json) — `7,907` bytes · `sha256: d8e4e17081bb3743b7d8c4dde9e3de61beec773f4efda30ea3fe034dd0aea862`
- [rerun-10-results.json](rerun-10-results.json) — `8,054` bytes · `sha256: 36ada21433dbd3aa50ca052175fb07353460b87c53c5d4922df457aa0b0808ee`

These synthetic files are ready for Repository Owner closure confirmation (`G03 §5.7.5`, `§5.11.1`) and Owner-mediated archival to the private evidence store if desired. No finding is marked `Closed` by this execution record alone; closure confirmation remains an Owner (`Approver`) act.
