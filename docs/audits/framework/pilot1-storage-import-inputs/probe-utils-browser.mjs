/**
 * Draft browser execution probe for PAGEWORKS-PILOT1-200 Batch 20 browser/DOM rows (4 rows):
 *   - INV:src/utils/workspaceImport.ts/html (browser DOMParser)
 *   - INV:src/utils/exportFiles.ts/contract-downloadblobfile
 *   - INV:src/utils/exportFiles.ts/contract-downloadjsonfile
 *   - INV:src/utils/exportFiles.ts/contract-downloadtextfile
 *
 * Serves an isolated Vite dev server rooted at `<subjectRoot>` on 127.0.0.1 and drives
 * real headless Chromium via `playwright-core` (resolved from `NODE_PATH`).
 *
 * Usage:
 *   node probe-utils-browser.mjs <subjectRoot> <repoRoot> <outJson> [chromeExecutablePath]
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [subjectRoot, repoRoot, outJson, chromeExeArg] = process.argv.slice(2);
if (!subjectRoot || !repoRoot || !outJson) {
  console.error('Usage: node probe-utils-browser.mjs <subjectRoot> <repoRoot> <outJson> [chromeExe]');
  process.exit(2);
}

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const viteMod = await import(pathToFileURL(path.join(subjectRoot, 'node_modules/vite/dist/node/index.js')).href);

const fixturesDir = path.join(repoRoot, 'docs/audits/framework/pilot1-storage-import-inputs/fixtures');
const inputs = JSON.parse(fs.readFileSync(path.join(fixturesDir, 'storage-inputs.json'), 'utf8'));
const htmlFixture = fs.readFileSync(path.join(fixturesDir, 'synthetic-folio.html'), 'utf8');
const blobFixture = fs.readFileSync(path.join(fixturesDir, 'synthetic-blob.txt'), 'utf8');
const utf8Fixture = fs.readFileSync(path.join(fixturesDir, 'synthetic-utf8.md'), 'utf8');
const roundtripJson = JSON.parse(
  fs.readFileSync(
    path.join(subjectRoot, 'docs/audits/framework/pilot1-reconciliation/workspace-roundtrip.pageworks.json'),
    'utf8'
  )
);

const harnessHtml = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Pilot 1 Browser Utils Probe</title></head>
<body>
  <button id="download-blob">Download Blob</button>
  <button id="download-json">Download JSON</button>
  <button id="download-text">Download Text</button>
  <script type="module">
    import { downloadBlobFile, downloadJsonFile, downloadTextFile } from '/src/utils/exportFiles.ts';
    import { parseImportedFilesDetailed } from '/src/utils/workspaceImport.ts';

    window.__revokedUrls = [];
    window.__createdUrls = [];
    const origCreate = URL.createObjectURL.bind(URL);
    const origRevoke = URL.revokeObjectURL.bind(URL);
    URL.createObjectURL = (blob) => {
      const u = origCreate(blob);
      window.__createdUrls.push(u);
      return u;
    };
    URL.revokeObjectURL = (u) => {
      window.__revokedUrls.push(u);
      return origRevoke(u);
    };

    window.__runHtmlImport = async (name, htmlText) => {
      const file = new File([htmlText], name, { type: 'text/html' });
      return await parseImportedFilesDetailed([file]);
    };

    window.__setupDownloads = (cfg) => {
      document.getElementById('download-blob').onclick = () => {
        downloadBlobFile(new Blob([cfg.blobText], { type: cfg.blobMime }), cfg.blobName);
      };
      document.getElementById('download-json').onclick = () => {
        downloadJsonFile(cfg.jsonPayload, cfg.jsonName);
      };
      document.getElementById('download-text').onclick = () => {
        downloadTextFile(cfg.utf8Text, cfg.textName, cfg.textMime);
      };
    };
    window.__probeReady = true;
  </script>
</body></html>`;

const server = await viteMod.createServer({
  root: subjectRoot,
  configFile: false,
  server: { host: '127.0.0.1', port: 0, strictPort: false },
  logLevel: 'silent',
  plugins: [
    {
      name: 'pilot1-utils-browser-harness',
      configureServer(srv) {
        srv.middlewares.use('/__pilot1-harness.html', async (_req, res) => {
          const transformed = await srv.transformIndexHtml('/__pilot1-harness.html', harnessHtml);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(transformed);
        });
      },
    },
  ],
});

await server.listen();
const addr = server.httpServer.address();
const baseUrl = `http://127.0.0.1:${addr.port}`;

const chromeExe =
  chromeExeArg ||
  (fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
    ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
    : undefined);

const browser = await chromium.launch({
  headless: true,
  ...(chromeExe ? { executablePath: chromeExe } : {}),
});

try {
  const browserVersion = browser.version();
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));

  await page.goto(`${baseUrl}/__pilot1-harness.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__probeReady === true);

  // 1. HTML import with real browser DOMParser
  const htmlRes = await page.evaluate(
    ([name, htmlText]) => window.__runHtmlImport(name, htmlText),
    ['synthetic-folio.html', htmlFixture]
  );
  const htmlBody = (htmlRes.items?.[0]?.draft?.sections ?? []).map((s) => s.body).join('\n');

  await page.evaluate(
    (cfg) => window.__setupDownloads(cfg),
    {
      blobText: blobFixture,
      blobName: inputs.blobDownload.name,
      blobMime: inputs.blobDownload.mime,
      jsonPayload: roundtripJson,
      jsonName: inputs.jsonDownload.name,
      utf8Text: utf8Fixture,
      textName: inputs.textDownload.name,
      textMime: inputs.textDownload.mime,
    }
  );

  async function captureDownload(selector) {
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click(selector)]);
    const suggested = dl.suggestedFilename();
    const tmpPath = await dl.path();
    const content = fs.readFileSync(tmpPath, 'utf8');
    // Allow setTimeout(..., 0) / microtask revokeObjectURL to run
    await page.waitForTimeout(150);
    return { suggested, bytes: Buffer.byteLength(content, 'utf8'), content };
  }

  const blobDl = await captureDownload('#download-blob');
  const jsonDl = await captureDownload('#download-json');
  const textDl = await captureDownload('#download-text');

  // downloadBlobFile revokes object URLs via window.setTimeout(..., 1000)
  await page.waitForFunction(
    () => window.__createdUrls.length === 3 && window.__createdUrls.every((u) => window.__revokedUrls.includes(u)),
    { timeout: 3000 }
  );

  const urlStats = await page.evaluate(() => ({
    createdCount: window.__createdUrls.length,
    revokedCount: window.__revokedUrls.length,
    allCreatedRevoked: window.__createdUrls.every((u) => window.__revokedUrls.includes(u)),
  }));

  let parsedJsonOk = false;
  try {
    const parsed = JSON.parse(jsonDl.content);
    parsedJsonOk = JSON.stringify(parsed) === JSON.stringify(roundtripJson);
  } catch {
    parsedJsonOk = false;
  }

  const output = {
    probe: 'probe-utils-browser.mjs',
    nodeVersion: process.version,
    platform: `${process.platform}-${process.arch}`,
    browserEngine: 'chromium',
    browserVersion,
    chromeExecutable: chromeExe ?? 'playwright-bundled',
    executedAt: new Date().toISOString(),
    pageErrors,
    urlStats,
    checks: {
      'INV:src/utils/workspaceImport.ts/html': {
        itemCount: htmlRes.items?.length ?? 0,
        mode: htmlRes.items?.[0]?.mode ?? null,
        title: htmlRes.items?.[0]?.title ?? null,
        hasHeadingOrBody: htmlBody.includes('Isolated Pilot 1 HTML body marker.'),
        errors: htmlRes.errors ?? [],
        pass:
          (htmlRes.errors?.length ?? 0) === 0 &&
          (htmlRes.items?.length ?? 0) === 1 &&
          htmlRes.items[0].mode === 'Formal Document' &&
          htmlRes.items[0].title === 'Synthetic HTML folio' &&
          htmlBody.includes('Isolated Pilot 1 HTML body marker.'),
      },
      'INV:src/utils/exportFiles.ts/contract-downloadblobfile': {
        suggestedFilename: blobDl.suggested,
        bytes: blobDl.bytes,
        contentMatches: blobDl.content === blobFixture,
        allCreatedUrlsRevoked: urlStats.allCreatedRevoked,
        pass:
          blobDl.suggested === inputs.blobDownload.name &&
          blobDl.content === blobFixture &&
          urlStats.allCreatedRevoked,
      },
      'INV:src/utils/exportFiles.ts/contract-downloadjsonfile': {
        suggestedFilename: jsonDl.suggested,
        bytes: jsonDl.bytes,
        parsedRoundTripEqual: parsedJsonOk,
        pass: jsonDl.suggested === inputs.jsonDownload.name && parsedJsonOk,
      },
      'INV:src/utils/exportFiles.ts/contract-downloadtextfile': {
        suggestedFilename: textDl.suggested,
        bytes: textDl.bytes,
        utf8ContentMatches: textDl.content === utf8Fixture,
        pass: textDl.suggested === inputs.textDownload.name && textDl.content === utf8Fixture,
      },
    },
  };

  const total = Object.keys(output.checks).length;
  const passed = Object.values(output.checks).filter((c) => c.pass).length;
  output.summary = { total, passed, failed: total - passed };
  fs.writeFileSync(outJson, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(`probe-utils-browser (${browserVersion}): ${passed}/${total} passed -> ${outJson}`);
  if (passed !== total || pageErrors.length > 0) {
    console.error('Browser probe failures:', { checks: output.checks, pageErrors });
    process.exitCode = 1;
  }
} finally {
  await browser.close();
  await server.close();
}
