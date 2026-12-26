import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { waitForRelease } from './wait-for-release.mjs';

const SHA = 'abc1234def';

/** Serves a small release. `broken(path, n)` may replace the answer to the nth request for a path. */
async function withSite(broken, run) {
  const files = {
    '/build-info.json': ['application/json', JSON.stringify({ sha: SHA })],
    '/': ['text/html', '<script type="module" src="/assets/index-A.js"></script><link href="/assets/index-A.css">'],
    '/assets/index-A.js': ['text/javascript', 'import("./View-A.js"); const deps = ["assets/Dialog-A.js"];'],
    '/assets/index-A.css': ['text/css', 'body{}'],
    '/assets/View-A.js': ['text/javascript', 'import"./index-A.js";'],
    '/assets/Dialog-A.js': ['text/javascript', ''],
  };
  const counts = {};
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    counts[path] = (counts[path] || 0) + 1;
    const [type, body] = broken(path, counts[path]) || files[path] || [];
    res.writeHead(type ? 200 : 404, type ? { 'Content-Type': type } : {}).end(body);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    await run(`http://127.0.0.1:${server.address().port}/`, counts);
  } finally {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
}

const options = { rounds: 3, intervalMs: 5 };

test('waits until the release was complete several times in a row', async () => {
  await withSite(() => null, async (url, counts) => {
    await waitForRelease(url, SHA, 5, options);
    assert.equal(counts['/build-info.json'], 3);
    assert.equal(counts['/assets/Dialog-A.js'], 3);
  });
});

test('starts again when the previous release answers once more', async () => {
  const old = ['application/json', JSON.stringify({ sha: 'fff0000' })];
  await withSite((path, n) => (path === '/build-info.json' && n === 2 ? old : null), async (url, counts) => {
    await waitForRelease(url, SHA, 5, options);
    assert.equal(counts['/build-info.json'], 5);
  });
});

test('starts again when a lazily loaded file is missing', async () => {
  await withSite((path, n) => (path === '/assets/View-A.js' && n === 2 ? [] : null), async (url, counts) => {
    await waitForRelease(url, SHA, 5, options);
    assert.equal(counts['/build-info.json'], 5);
  });
});

test('does not accept a page in place of an app file', async () => {
  const page = ['text/html', '<p>page</p>'];
  await withSite((path) => (path === '/assets/Dialog-A.js' ? page : null), async (url) => {
    await assert.rejects(waitForRelease(url, SHA, 0.1, options), /Dialog-A\.js is not served yet/);
  });
});
