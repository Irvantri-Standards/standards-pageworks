// Waits until production serves a release completely (#436). One answer from build-info.json is
// not enough: while a release spreads, the next request can still reach a server without its files.
// The app then reloads itself to recover (docs/adr/0052) and the reload breaks a running check.

const NO_CACHE = { headers: { 'Cache-Control': 'no-cache' } };
const FILE = /(?:\/assets\/|"assets\/|"\.\/)([\w.-]+\.(?:js|css))/g;

/** Loads the page and every app file it can reach. Throws when one is missing. */
async function checkFiles(baseUrl) {
  const read = async (path, type) => {
    const res = await fetch(`${baseUrl}${path}`, NO_CACHE);
    if (!res.ok || !(res.headers.get('content-type') || '').includes(type)) {
      throw new Error(`/${path} is not served yet (HTTP ${res.status})`);
    }
    return res.text();
  };
  const seen = new Set();
  let texts = [await read('', 'text/html')];
  while (texts.length > 0) {
    const names = new Set(texts.flatMap((text) => [...text.matchAll(FILE)].map((match) => match[1])));
    const next = [...names].filter((name) => !seen.has(name));
    next.forEach((name) => seen.add(name));
    texts = await Promise.all(
      next.map((name) => read(`assets/${name}`, name.endsWith('.css') ? 'text/css' : 'javascript'))
    );
  }
  if (seen.size === 0) throw new Error('the page names no app files');
  return seen.size;
}

/** Resolves after `rounds` complete answers in a row, `intervalMs` apart. */
export async function waitForRelease(baseUrl, expectedSha, timeoutSec, { rounds = 4, intervalMs = 5000 } = {}) {
  const expected = expectedSha.trim().toLowerCase();
  const start = Date.now();
  const elapsed = () => ((Date.now() - start) / 1000).toFixed(1);
  let complete = 0;
  let lastSeen = 'unreachable';
  console.log(`Waiting up to ${timeoutSec}s for ${baseUrl} to serve commit ${expected.slice(0, 7)} completely…`);

  while (Date.now() < start + timeoutSec * 1000) {
    try {
      const res = await fetch(`${baseUrl}build-info.json?t=${Date.now()}`, NO_CACHE);
      if (!res.ok) throw new Error(`build-info.json: HTTP ${res.status}`);
      const info = await res.json();
      const sha = String(info?.sha || '').trim().toLowerCase();
      if (!sha || !(sha.startsWith(expected) || expected.startsWith(sha))) {
        throw new Error(`live=${sha.slice(0, 7) || 'empty sha'} (built ${info?.builtAt || 'unknown'})`);
      }
      const files = await checkFiles(baseUrl);
      complete += 1;
      if (complete >= rounds) {
        console.log(`PASS [deploy] Commit ${sha.slice(0, 7)} and its ${files} app files served ${rounds} times in a row after ${elapsed()}s`);
        return;
      }
      lastSeen = `complete ${complete} of ${rounds} times`;
    } catch (err) {
      complete = 0;
      lastSeen = err instanceof Error ? err.message : String(err);
    }
    console.log(`  [${elapsed()}s] still waiting (${lastSeen})…`);
    await new Promise((done) => setTimeout(done, intervalMs));
  }
  throw new Error(`Timed out after ${timeoutSec}s waiting for ${baseUrl} to serve ${expected.slice(0, 7)} (last seen: ${lastSeen})`);
}
