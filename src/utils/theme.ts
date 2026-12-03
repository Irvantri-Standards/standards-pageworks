import { ThemeMode } from '../types/pageworks';

export const THEME_KEY = 'pageworks-theme-v1';
export const THEME_MODES: ThemeMode[] = ['light', 'irvantri', 'dark', 'system'];

export function getSavedTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved && THEME_MODES.includes(saved as ThemeMode)) {
      return saved as ThemeMode;
    }
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export function applyThemeMode(mode: ThemeMode): void {
  const sysDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const resolvedDark = mode === 'dark' || (mode === 'system' && sysDark);

  document.documentElement.classList.toggle('dark', resolvedDark);
  if (mode === 'irvantri') {
    document.documentElement.setAttribute('data-theme', 'irvantri');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
  if (document.documentElement.style) {
    document.documentElement.style.colorScheme = resolvedDark ? 'dark' : 'light';
  }

  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function getThemeTooltip(mode: ThemeMode): string {
  switch (mode) {
    case 'light':
      return 'Theme: Light (click for Irvantri)';
    case 'irvantri':
      return 'Theme: Irvantri (click for Dark)';
    case 'dark':
      return 'Theme: Dark (click for System)';
    case 'system':
      return 'Theme: System (click for Light)';
  }
}

export function nextThemeMode(mode: ThemeMode): ThemeMode {
  const idx = THEME_MODES.indexOf(mode);
  return THEME_MODES[(idx + 1) % THEME_MODES.length];
}
