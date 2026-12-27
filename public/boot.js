/*
 * Sets the theme and motion attributes before the first paint, so a visitor
 * who chose Night never sees a flash of Day. It is a plain blocking script
 * because modules run after the page has painted, and a separate file because
 * the Content Security Policy forbids inline scripts.
 *
 * src/lib/display.js keeps the same attributes current once the app runs. The
 * storage key and the attribute values must match in both files.
 */
(function () {
  var root = document.documentElement;
  var stored = {};
  try {
    var raw = localStorage.getItem('strongroom_prefs_v1');
    stored = (raw && JSON.parse(raw).display) || {};
  } catch {
    stored = {};
  }
  var prefers = function (query) {
    return window.matchMedia ? window.matchMedia(query).matches : false;
  };
  var night =
    stored.theme === 'night' ||
    (stored.theme !== 'day' && prefers('(prefers-color-scheme: dark)'));
  var calm =
    stored.motion === 'calm' ||
    (stored.motion !== 'full' && prefers('(prefers-reduced-motion: reduce)'));
  root.dataset.theme = night ? 'night' : 'day';
  root.dataset.motion = calm ? 'calm' : 'full';
})();
