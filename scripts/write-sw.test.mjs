import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import vm from 'node:vm';
import { buildSwConfig, renderSwSource } from './write-sw.mjs';

function createFixtureDist(dir, { sha = 'abc1234', entryJs = 'index-AAA.js', fontBytes = 'woff2-v1' } = {}) {
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'fonts'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'icons'), { recursive: true });

  fs.writeFileSync(
    path.join(dir, 'index.html'),
    `<!doctype html><html><head>
      <script type="module" crossorigin src="/assets/${entryJs}"></script>
      <link rel="stylesheet" crossorigin href="/assets/index-CSS.css">
    </head><body></body></html>`
  );
  fs.writeFileSync(path.join(dir, 'manifest.webmanifest'), '{}');
  fs.writeFileSync(path.join(dir, 'theme-init.js'), '/* theme */');
  fs.writeFileSync(path.join(dir, 'boot-recovery.js'), '/* recovery */');
  fs.writeFileSync(path.join(dir, 'favicon.ico'), 'ico');
  fs.writeFileSync(path.join(dir, 'icons/app-icon.svg'), '<svg/>');
  fs.writeFileSync(path.join(dir, 'build-info.json'), JSON.stringify({ shortSha: sha }));

  fs.writeFileSync(path.join(dir, `assets/${entryJs}`), 'console.log("entry");');
  fs.writeFileSync(path.join(dir, 'assets/index-CSS.css'), 'body{}');
  fs.writeFileSync(path.join(dir, 'assets/DocumentEditor-111.js'), 'export const doc = 1;');
  fs.writeFileSync(path.join(dir, 'assets/PresentationEditor-222.js'), 'export const deck = 2;');
  fs.writeFileSync(path.join(dir, 'assets/pdfFinish-333.js'), 'export const pdf = 3;');
  fs.writeFileSync(path.join(dir, 'assets/workspaceImport-444.js'), 'export const imp = 4;');
  fs.writeFileSync(path.join(dir, 'assets/WorkbenchSidebar-555.js'), 'export const sb = 5;');
  fs.writeFileSync(path.join(dir, 'assets/WorkspaceAssetsView-666.js'), 'export const av = 6;');
  fs.writeFileSync(path.join(dir, 'assets/AssetInspectDialog-777.js'), 'export const ad = 7;');

  fs.writeFileSync(path.join(dir, 'fonts/NotoSans-Regular.woff2'), fontBytes);
  fs.writeFileSync(path.join(dir, 'fonts/OFL.txt'), 'SIL OFL 1.1');
}

const typed = (type) => ({ get: (name) => (name === 'content-type' ? type : null) });

function runSwSandbox(swSource, initialCacheNames = [], htmlPaths = [], net = { offline: false }) {
  const listeners = new Map();
  const store = new Map(initialCacheNames.map((name) => [name, new Map()]));
  const deleted = [];
  const fetched = [];

  const makeCache = (name) => ({
    async match(req) {
      const key = typeof req === 'string' ? req : new URL(req.url).pathname;
      return store.get(name)?.get(key) ?? undefined;
    },
    async put(req, res) {
      if (!store.has(name)) store.set(name, new Map());
      const key = typeof req === 'string' ? req : new URL(req.url).pathname;
      store.get(name).set(key, res);
    },
  });

  const caches = {
    async open(name) {
      if (!store.has(name)) store.set(name, new Map());
      return makeCache(name);
    },
    async keys() {
      return Array.from(store.keys());
    },
    async delete(name) {
      deleted.push(name);
      return store.delete(name);
    },
  };

  const self = {
    location: { origin: 'https://pageworks.irvantri.blog' },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    async skipWaiting() {},
    clients: { async claim() {} },
  };

  const fetchMock = async (req) => {
    const pathname = typeof req === 'string' ? req : new URL(req.url).pathname;
    fetched.push(pathname);
    if (net.offline) throw new TypeError('Failed to fetch');
    return {
      headers: typed(htmlPaths.includes(pathname) ? 'text/html' : 'text/javascript'),
      ok: true,
      type: 'basic',
      body: `network:${pathname}`,
      clone() {
        return { ...this };
      },
    };
  };

  vm.runInNewContext(swSource, { self, caches, fetch: fetchMock, URL, Set, Promise });

  return { listeners, store, deleted, fetched };
}

describe('scripts/write-sw.mjs', () => {
  it('excludes fonts and lazy chunks from PRECACHE_URLS and keeps only core shell assets', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-'));
    try {
      createFixtureDist(tmpDir);
      const config = buildSwConfig(tmpDir);

      assert.ok(config.appCache.startsWith('pageworks-app-abc1234-'));
      assert.ok(config.fontCache.startsWith('pageworks-fonts-'));
      assert.equal(config.runtimeCache, 'pageworks-runtime-abc1234');

      assert.ok(config.precacheUrls.includes('/'));
      assert.ok(!config.precacheUrls.includes('/index.html'), 'it redirects to / on Cloudflare (#366)');
      assert.ok(config.precacheUrls.includes('/assets/index-AAA.js'));
      assert.ok(config.precacheUrls.includes('/assets/index-CSS.css'));
      assert.ok(config.precacheUrls.includes('/manifest.webmanifest'));
      assert.ok(config.precacheUrls.includes('/theme-init.js'));
      assert.ok(config.precacheUrls.includes('/boot-recovery.js'));
      assert.ok(config.precacheUrls.includes('/icons/app-icon.svg'));

      for (const u of config.precacheUrls) {
        assert.ok(!u.startsWith('/fonts/'), `font URL leaked into PRECACHE_URLS: ${u}`);
      }
      for (const lazy of [
        '/assets/DocumentEditor-111.js',
        '/assets/PresentationEditor-222.js',
        '/assets/pdfFinish-333.js',
        '/assets/workspaceImport-444.js',
        '/assets/WorkbenchSidebar-555.js',
        '/assets/WorkspaceAssetsView-666.js',
        '/assets/AssetInspectDialog-777.js',
      ]) {
        assert.ok(!config.precacheUrls.includes(lazy), `lazy chunk leaked into PRECACHE_URLS: ${lazy}`);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('preserves matching pageworks-fonts-${fontHash} across code-only deployments and evicts stale caches', async () => {
    const dirV1 = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-v1-'));
    const dirV2 = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-v2-'));
    const dirV3 = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-v3-'));
    try {
      createFixtureDist(dirV1, { sha: 'sha1111', entryJs: 'index-V1.js', fontBytes: 'same-woff2' });
      createFixtureDist(dirV2, { sha: 'sha2222', entryJs: 'index-V2.js', fontBytes: 'same-woff2' });
      createFixtureDist(dirV3, { sha: 'sha3333', entryJs: 'index-V3.js', fontBytes: 'updated-woff2' });

      const c1 = buildSwConfig(dirV1);
      const c2 = buildSwConfig(dirV2);
      const c3 = buildSwConfig(dirV3);

      // Code-only deploy: fontCache stays identical, appCache & runtimeCache change
      assert.equal(c1.fontCache, c2.fontCache);
      assert.notEqual(c1.appCache, c2.appCache);
      assert.notEqual(c1.runtimeCache, c2.runtimeCache);

      // Font change deploy: fontCache changes
      assert.notEqual(c2.fontCache, c3.fontCache);

      // Simulate activate on v2 with v1 caches + legacy cache present
      const sbV2 = runSwSandbox(renderSwSource(c2), [
        c1.appCache,
        c1.fontCache,
        c1.runtimeCache,
        'pageworks-legacy-12345678',
        'unrelated-cache',
      ]);
      let waitPromise;
      sbV2.listeners.get('activate')({ waitUntil(p) { waitPromise = p; } });
      await waitPromise;

      assert.ok(sbV2.store.has(c1.fontCache), 'activate must preserve matching pageworks-fonts-${fontHash}');
      assert.ok(sbV2.store.has('unrelated-cache'), 'activate must not delete non-pageworks caches');
      assert.ok(sbV2.deleted.includes(c1.appCache), 'activate must delete stale pageworks-app-*');
      assert.ok(sbV2.deleted.includes(c1.runtimeCache), 'activate must delete stale pageworks-runtime-*');
      assert.ok(sbV2.deleted.includes('pageworks-legacy-12345678'), 'activate must delete legacy pageworks-*');

      // Simulate activate on v3 when fontHash changed -> old font cache IS deleted
      const sbV3 = runSwSandbox(renderSwSource(c3), [c2.appCache, c2.fontCache, c2.runtimeCache]);
      sbV3.listeners.get('activate')({ waitUntil(p) { waitPromise = p; } });
      await waitPromise;
      assert.ok(sbV3.deleted.includes(c2.fontCache), 'activate must delete stale pageworks-fonts-* when fontHash changes');
    } finally {
      fs.rmSync(dirV1, { recursive: true, force: true });
      fs.rmSync(dirV2, { recursive: true, force: true });
      fs.rmSync(dirV3, { recursive: true, force: true });
    }
  });

  it('routes /fonts/* to FONT_CACHE and lazy /assets/* to RUNTIME_CACHE cache-first', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-fetch-'));
    try {
      createFixtureDist(tmpDir);
      const config = buildSwConfig(tmpDir);
      const sb = runSwSandbox(renderSwSource(config));

      const dispatchFetch = async (pathname) => {
        let resPromise;
        sb.listeners.get('fetch')({
          request: { method: 'GET', mode: 'cors', url: `https://pageworks.irvantri.blog${pathname}` },
          respondWith(p) { resPromise = p; },
        });
        return resPromise;
      };

      // First fetch of font populates FONT_CACHE; second fetch serves from cache
      await dispatchFetch('/fonts/NotoSans-Regular.woff2');
      await dispatchFetch('/fonts/NotoSans-Regular.woff2');
      assert.ok(sb.store.get(config.fontCache)?.has('/fonts/NotoSans-Regular.woff2'));
      assert.equal(sb.fetched.filter((u) => u === '/fonts/NotoSans-Regular.woff2').length, 1);

      // First fetch of lazy chunk populates RUNTIME_CACHE; second fetch serves from cache
      await dispatchFetch('/assets/DocumentEditor-111.js');
      await dispatchFetch('/assets/DocumentEditor-111.js');
      assert.ok(sb.store.get(config.runtimeCache)?.has('/assets/DocumentEditor-111.js'));
      assert.equal(sb.fetched.filter((u) => u === '/assets/DocumentEditor-111.js').length, 1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('never stores or serves HTML as an asset (#362)', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-html-'));
    try {
      createFixtureDist(tmpDir);
      const config = buildSwConfig(tmpDir);
      const entry = '/assets/index-AAA.js';
      const lazy = '/assets/DocumentEditor-111.js';
      const install = (sb) => {
        let done;
        sb.listeners.get('install')({ waitUntil(p) { done = p; } });
        return done;
      };
      await assert.rejects(install(runSwSandbox(renderSwSource(config), [], [entry])), /Unusable response/);

      const sb = runSwSandbox(renderSwSource(config));
      await install(sb);
      assert.deepEqual([...sb.store.get(config.appCache).keys()].sort(), config.precacheUrls);

      const html = { ok: true, type: 'basic', body: 'html', headers: typed('text/html; charset=utf-8') };
      sb.store.set(config.runtimeCache, new Map([[lazy, html]]));
      let response;
      sb.listeners.get('fetch')({
        request: { method: 'GET', mode: 'cors', url: `https://pageworks.irvantri.blog${lazy}` },
        respondWith(p) { response = p; },
      });
      assert.equal((await response).body, `network:${lazy}`);
      assert.equal(sb.store.get(config.runtimeCache).get(lazy).body, `network:${lazy}`);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serves the stored start page offline and stores no other page as it (#366)', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-sw-offline-'));
    try {
      createFixtureDist(tmpDir);
      const config = buildSwConfig(tmpDir);
      const net = { offline: false };
      const sb = runSwSandbox(renderSwSource(config), [], [], net);
      let installed;
      sb.listeners.get('install')({ waitUntil(p) { installed = p; } });
      await installed;
      const open = async (pathname) => {
        let response;
        sb.listeners.get('fetch')({
          request: { method: 'GET', mode: 'navigate', url: `https://pageworks.irvantri.blog${pathname}` },
          respondWith(p) { response = p; },
        });
        return (await response)?.body;
      };
      await open('/icons/app-icon.svg');
      net.offline = true;
      assert.equal(await open('/'), 'network:/');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serves missing files as uncached 404s in the deploy settings (#362)', () => {
    const root = path.resolve(import.meta.dirname, '..');
    assert.match(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8'), /"not_found_handling": "none"/);
    const headers = fs.readFileSync(path.join(root, 'public/_headers'), 'utf8');
    assert.match(headers, /\n\/assets\/\*\n {2}Cache-Control: public, max-age=0, must-revalidate\n/);
  });
});
