(function () {
  try {
    var mode = localStorage.getItem('pageworks-theme-v1') || 'light';
    var sysDark =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = mode === 'dark' || (mode === 'system' && sysDark);
    var root = document.documentElement;
    root.classList.toggle('dark', isDark);
    if (mode === 'irvantri') {
      root.setAttribute('data-theme', 'irvantri');
    } else {
      root.removeAttribute('data-theme');
    }
    root.style.colorScheme = isDark ? 'dark' : 'light';
  } catch (_) {
    // ignore storage access errors before paint
  }
})();
