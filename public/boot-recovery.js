// Recovers when a release leaves this browser without a working app file (docs/adr/0052).
// Runs before the app. It refreshes downloaded app files only, never saved work.
(function () {
  var KEY = 'pageworks-recovery-v1';
  var DELAYS_MS = [500, 4000, 12000];
  var WINDOW_MS = 60000;
  var recovering = false;

  function isAsset(url) {
    return typeof url === 'string' && url.indexOf(location.origin + '/assets/') === 0;
  }

  /** Returns how many tries were already made, or null when no more are allowed. */
  function takeAttempt() {
    try {
      var last = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      var count = last && Date.now() - last.at < WINDOW_MS ? last.count : 0;
      if (count >= DELAYS_MS.length) return null;
      sessionStorage.setItem(KEY, JSON.stringify({ count: count + 1, at: Date.now() }));
      return count;
    } catch (_) {
      return null; // without a counter, reloading could loop
    }
  }

  function assetUrls() {
    var urls = performance.getEntriesByType('resource').map(function (entry) {
      return entry.name;
    });
    document.querySelectorAll('script[src], link[href]').forEach(function (el) {
      urls.push(el.src || el.href);
    });
    return Array.from(new Set(urls.filter(isAsset)));
  }

  function forgetInCacheStorage(url) {
    if (!('caches' in window)) return Promise.resolve();
    return caches.keys().then(function (names) {
      return Promise.all(
        names
          .filter(function (name) {
            return name.indexOf('pageworks-') === 0;
          })
          .map(function (name) {
            return caches.open(name).then(function (cache) {
              return cache.delete(url);
            });
          })
      );
    });
  }

  function refresh(url) {
    return forgetInCacheStorage(url)
      .then(function () {
        return fetch(url, { cache: 'reload' });
      })
      .catch(function () {
        // the next try, or the help message, covers a file that is still missing
      });
  }

  /** Refreshes the app files and reloads. Returns false when it cannot help any more. */
  window.pageworksRecover = function () {
    if (recovering) return true;
    if (navigator.onLine === false) return false;
    var attempt = takeAttempt();
    if (attempt === null) return false;
    recovering = true;
    setTimeout(function () {
      Promise.all(assetUrls().map(refresh)).then(function () {
        location.reload();
      });
    }, DELAYS_MS[attempt]);
    return true;
  };

  function showHelp() {
    var root = document.getElementById('root');
    if (!root || root.hasChildNodes()) return;
    var box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'margin:auto;max-width:28rem;padding:1.5rem;line-height:1.5';
    var text = document.createElement('p');
    text.textContent =
      'Pageworks could not start. Your saved work is still in this browser. Do not clear the data of this site, because that deletes it. Check your connection and try again.';
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Try again';
    button.style.cssText = 'margin-top:1rem;min-height:44px;padding:0 1rem;border:1px solid;border-radius:4px';
    button.addEventListener('click', function () {
      try {
        sessionStorage.removeItem(KEY);
      } catch (_) {
        // reload below still gives one more try
      }
      if (!window.pageworksRecover()) location.reload();
    });
    box.append(text, button);
    root.append(box);
  }

  window.addEventListener(
    'error',
    function (event) {
      var el = event.target;
      if (!el || (el.tagName !== 'SCRIPT' && el.rel !== 'stylesheet') || !isAsset(el.src || el.href)) return;
      var root = document.getElementById('root');
      if (root && root.hasChildNodes()) return; // the app is running and handles its own files
      if (!window.pageworksRecover()) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showHelp);
        else showHelp();
      }
    },
    true
  );
})();
