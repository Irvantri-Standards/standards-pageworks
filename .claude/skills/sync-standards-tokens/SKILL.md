---
name: sync-standards-tokens
description: >-
  Safely update Standards Pageworks design tokens and themes from the single
  authoritative source Irvantri-Standards/standards-design (REC-A04-031), preserving
  Light, Irvantri, and Dark WCAG 2.2 AA contrast parity.
---

# Sync Standards Design Tokens (`REC-A04-031`)

`Irvantri-Standards/standards-design` (**Standards Design**) is the single authoritative source of truth for colors, themes, typography, spacing, elevation, and tokens (`B02`, `B03`, `B04`, `D01`, `AST-D01-01`/`02`).

## 1. Upstream First (Never Hand-Edit `irvantri-tokens.css`)

- If a token value needs to change or a new token is needed, author it in `Irvantri-Standards/standards-design` first:
  1. Update `02_Assets/AST-D01-01_Design-Tokens.json` (and governing standard docs if required).
  2. Rebuild with `python3 08_Tools/build_tokens_css.py` and pass `make check`, or follow its `update-design-tokens` skill.
  3. Merge its pull request to `main` under its `AGENTS.md`. The merged commit is the source for this repository.
- **Never** edit `src/styles/irvantri-tokens.css` manually in `standards-pageworks`.

## 2. Sync Vendored Tokens into `standards-pageworks`

From the `standards-pageworks` root on a feature branch:
```bash
# Uses the sibling ../standards-design by default (or set STANDARDS_DESIGN_DIR / --source)
npm run sync:tokens
npm run sync:tokens -- --check
```

Inspect `git diff src/styles/irvantri-tokens.css` to see added, renamed, or changed `--is-*` custom properties.

## 3. Map Any New Tokens in `src/index.css` & Docs

- Update Tailwind v4 `@theme` mappings or `[data-theme="irvantri"]` / `.dark` aliases in `src/index.css` only for tokens introduced or changed upstream.
- Keep `DESIGN.md` aligned if documented token values changed.

## 4. Verify Contrast, Build & E2E

```bash
npm run check
npm run sync:tokens -- --check
```

Open a PR and verify all three workflows pass:
- **CI** (`ci.yml`)
- **Upstream design-token drift check** (`token-drift.yml`)
- **Browser E2E verification** (`e2e.yml`, which audits Light, Irvantri, and Dark themes with `axe-core` WCAG 2.2 AA)
