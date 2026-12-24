import test from 'node:test';
import assert from 'node:assert/strict';
import { loadOrRecover } from './releaseRecovery';
import { clearLastStorageError, getLastStorageError, saveWorkspaceAssets } from './storage';

const pending = Symbol('pending');
const settle = (p: Promise<unknown>) =>
  Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(pending), 20))]);
const missing = () => Promise.reject(new Error('Failed to fetch dynamically imported module'));

test('loadOrRecover reloads for a missing view only when no work is unsaved (#362)', async () => {
  const globals = globalThis as { window?: unknown; localStorage?: unknown };
  let reloads = 0;
  let canRecover = true;
  globals.window = { pageworksRecover: () => canRecover && Boolean((reloads += 1)) };
  try {
    assert.equal(await loadOrRecover(async () => 'view'), 'view');
    assert.equal(await settle(loadOrRecover(missing)), pending, 'the app must stay open');
    assert.equal(reloads, 1);

    canRecover = false;
    assert.equal(await settle(loadOrRecover(missing)), pending);
    assert.match(getLastStorageError() || '', /Check your connection/);

    canRecover = true;
    globals.localStorage = {
      getItem: () => null,
      setItem: () => {
        throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
      },
    };
    saveWorkspaceAssets({ 'a.png': 'data:image/png;base64,AAAA' });
    assert.equal(await settle(loadOrRecover(missing)), pending);
    assert.equal(reloads, 1, 'unsaved work must stop the reload');
    assert.match(getLastStorageError() || '', /export the workspace as JSON, then reload/);
  } finally {
    clearLastStorageError();
    delete globals.window;
    delete globals.localStorage;
  }
});
