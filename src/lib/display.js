/**
 * Resolves the display preferences against the operating system and writes
 * them to the root element, where the stylesheet reads them. public/boot.js
 * does the same before the first paint.
 */
const DARK_QUERY = '(prefers-color-scheme: dark)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** Browser chrome color for each theme; matches --color-paper. */
const THEME_COLORS = { day: '#dceae8', night: '#062527' };

function matches(query) {
  return window.matchMedia?.(query).matches ?? false;
}

/** @param {{ theme: string, motion: string }} display */
export function applyDisplay({ theme, motion }) {
  const resolvedTheme =
    theme === 'system' ? (matches(DARK_QUERY) ? 'night' : 'day') : theme;
  const resolvedMotion =
    motion === 'system'
      ? matches(REDUCED_MOTION_QUERY)
        ? 'calm'
        : 'full'
      : motion;

  const root = document.documentElement;
  root.dataset.theme = resolvedTheme;
  root.dataset.motion = resolvedMotion;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[resolvedTheme]);
}

/**
 * Calls back when the operating system changes its color scheme or motion
 * setting while the page is open.
 * @param {() => void} listener
 */
export function subscribeToSystemDisplay(listener) {
  const queries = [DARK_QUERY, REDUCED_MOTION_QUERY]
    .map((query) => window.matchMedia?.(query))
    .filter(Boolean);
  queries.forEach((query) => query.addEventListener('change', listener));
  return () =>
    queries.forEach((query) => query.removeEventListener('change', listener));
}

/** Whether movement should be left out, whichever way that was asked for. */
export function isCalm() {
  return document.documentElement.dataset.motion === 'calm';
}
