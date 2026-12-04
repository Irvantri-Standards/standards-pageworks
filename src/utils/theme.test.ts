import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  THEME_KEY,
  THEME_MODES,
  applyThemeMode,
  getSavedTheme,
  getThemeTooltip,
  nextThemeMode,
} from './theme.ts';

function installMockDom(opts: { savedTheme?: string | null; prefersDark?: boolean; throwOnStorage?: boolean } = {}) {
  const store = new Map<string, string>();
  if (opts.savedTheme !== undefined && opts.savedTheme !== null) {
    store.set(THEME_KEY, opts.savedTheme);
  }

  const classes = new Set<string>();
  const attrs = new Map<string, string>();

  const mockStorage = {
    getItem(key: string) {
      if (opts.throwOnStorage) throw new Error('Storage disabled');
      return store.has(key) ? store.get(key)! : null;
    },
    setItem(key: string, value: string) {
      if (opts.throwOnStorage) throw new Error('Storage disabled');
      store.set(key, value);
    },
  };

  const style = { colorScheme: '' };

  const mockDocument = {
    documentElement: {
      style,
      classList: {
        toggle(cls: string, force?: boolean) {
          if (force === undefined) {
            if (classes.has(cls)) classes.delete(cls);
            else classes.add(cls);
          } else if (force) {
            classes.add(cls);
          } else {
            classes.delete(cls);
          }
          return classes.has(cls);
        },
        contains(cls: string) {
          return classes.has(cls);
        },
      },
      setAttribute(name: string, value: string) {
        attrs.set(name, value);
      },
      removeAttribute(name: string) {
        attrs.delete(name);
      },
      getAttribute(name: string) {
        return attrs.get(name) ?? null;
      },
    },
  };

  const mockWindow = {
    matchMedia(query: string) {
      return { matches: query === '(prefers-color-scheme: dark)' ? Boolean(opts.prefersDark) : false };
    },
  };

  const prevLocalStorage = (globalThis as any).localStorage;
  const prevDocument = (globalThis as any).document;
  const prevWindow = (globalThis as any).window;

  (globalThis as any).localStorage = mockStorage;
  (globalThis as any).document = mockDocument;
  (globalThis as any).window = mockWindow;

  return {
    store,
    classes,
    attrs,
    style,
    restore() {
      (globalThis as any).localStorage = prevLocalStorage;
      (globalThis as any).document = prevDocument;
      (globalThis as any).window = prevWindow;
    },
  };
}

test('getSavedTheme returns valid stored mode or defaults cleanly to light', () => {
  const dom1 = installMockDom({ savedTheme: 'irvantri' });
  try {
    assert.equal(getSavedTheme(), 'irvantri');
  } finally {
    dom1.restore();
  }

  const dom2 = installMockDom({ savedTheme: 'unknown-theme' });
  try {
    assert.equal(getSavedTheme(), 'light');
  } finally {
    dom2.restore();
  }

  const dom3 = installMockDom({ throwOnStorage: true });
  try {
    assert.equal(getSavedTheme(), 'light');
  } finally {
    dom3.restore();
  }
});

test('applyThemeMode toggles dark class, irvantri data-theme attribute, colorScheme, and persists selection', () => {
  const dom = installMockDom({ prefersDark: true });
  try {
    applyThemeMode('light');
    assert.equal(dom.classes.has('dark'), false);
    assert.equal(dom.attrs.get('data-theme'), 'light');
    assert.equal(dom.style.colorScheme, 'light');
    assert.equal(dom.store.get(THEME_KEY), 'light');

    applyThemeMode('irvantri');
    assert.equal(dom.classes.has('dark'), false);
    assert.equal(dom.attrs.get('data-theme'), 'irvantri');
    assert.equal(dom.style.colorScheme, 'light');
    assert.equal(dom.store.get(THEME_KEY), 'irvantri');

    applyThemeMode('dark');
    assert.equal(dom.classes.has('dark'), true);
    assert.equal(dom.attrs.get('data-theme'), 'dark');
    assert.equal(dom.style.colorScheme, 'dark');
    assert.equal(dom.store.get(THEME_KEY), 'dark');

    applyThemeMode('system');
    assert.equal(dom.classes.has('dark'), true, 'system mode resolves dark when prefers-color-scheme: dark matches');
    assert.equal(dom.attrs.get('data-theme'), 'dark');
    assert.equal(dom.style.colorScheme, 'dark');
    assert.equal(dom.store.get(THEME_KEY), 'system');
  } finally {
    dom.restore();
  }

  const domLightSys = installMockDom({ prefersDark: false, throwOnStorage: true });
  try {
    applyThemeMode('system');
    assert.equal(domLightSys.classes.has('dark'), false);
    assert.equal(domLightSys.attrs.get('data-theme'), 'light');
    assert.equal(domLightSys.style.colorScheme, 'light');
  } finally {
    domLightSys.restore();
  }
});

test('nextThemeMode cycles through all 4 modes and getThemeTooltip labels each mode', () => {
  assert.deepEqual(THEME_MODES, ['light', 'irvantri', 'dark', 'system']);
  assert.equal(nextThemeMode('light'), 'irvantri');
  assert.equal(nextThemeMode('irvantri'), 'dark');
  assert.equal(nextThemeMode('dark'), 'system');
  assert.equal(nextThemeMode('system'), 'light');

  for (const mode of THEME_MODES) {
    const tooltip = getThemeTooltip(mode);
    assert.ok(tooltip.startsWith('Theme: '), `Unexpected tooltip for ${mode}: ${tooltip}`);
  }
});

test('vendored irvantri-tokens.css keeps OS dark mode from overriding the Irvantri theme (D01 §5.2.3, B02 §5.8)', () => {
  const css = readFileSync(new URL('../styles/irvantri-tokens.css', import.meta.url), 'utf8');
  const media = css.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*([^{]+?)\s*\{/);
  assert.ok(media, 'Expected an @media (prefers-color-scheme: dark) block in irvantri-tokens.css');
  assert.equal(media[1], ':root:not([data-theme="light"]):not([data-theme="irvantri"])');
  assert.match(css, /\[data-theme="irvantri"\]\s*\{/);
});
