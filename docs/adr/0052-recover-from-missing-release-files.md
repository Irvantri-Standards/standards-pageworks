# 0052. Recover when a release leaves an app file missing

- **Status:** Accepted
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Amends:** [0009](0009-offline-pwa-fonts-tokens-press-geometry.md), how the Service Worker stores app files; [0014](0014-committed-wrangler-config-and-previews.md), `dist/` served as a single-page app.
- **Context:** While a deploy spreads, a new page can ask for a file that is not available everywhere yet. The old settings answered with `index.html`, status 200 and a one-year cache. The browser kept that answer, so the app stayed blank after normal reloads. It was seen on 1 of 30 loads during one deploy. A tab left open across a release also went blank when it needed a replaced editor file.
- **Decision:**
  1. **`wrangler.jsonc`:** `not_found_handling` is `none`. The app routes by URL hash, so it needs no fallback page.
  2. **`public/_headers`:** `/assets/*` is revalidated on every use. A Cloudflare header rule also applies to a 404, so a long cache would keep the error instead.
  3. **Service Worker:** it installs from the network, not from the browser cache, and never stores or serves HTML as an asset.
  4. **`public/boot-recovery.js`:** when an app file fails before the app starts, it refreshes the app files and reloads, up to three times in a minute. Then it shows a message with a **Try again** button.
  5. **`loadOrRecover()`:** when a lazily loaded view fails, the page reloads into the new release. If work is unsaved, it shows an alert instead.
- **Saved work:** recovery deletes only `/assets/` entries in the `pageworks-*` Cache Storage. It never reads or writes `localStorage`.
- **Rationale:** The two settings stop new cases. The script is needed for browsers that already hold a wrong answer. It is a separate file because an older Service Worker would serve its stored copy of `theme-init.js`.
- **Alternatives:** Keeping the long cache with a Worker script that sets headers per response was rejected: it adds code to run and maintain on every request. Asking people to clear site data was rejected because that deletes their work.
- **Consequence:** An unknown path now returns an empty 404 instead of the app. Without a Service Worker, a repeat visit sends one short check per app file. To undo, supersede this record and restore the two settings together.
- **Tracking:** [Issue #362](https://github.com/Irvantri-Standards/standards-pageworks/issues/362)
