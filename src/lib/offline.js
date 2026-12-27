import { withBase } from './basePath';

/**
 * Registers the worker that keeps a copy of the application files, so the
 * tools open without a connection. The build writes sw.js, so development has
 * none. It stores application code only and never sees what a tool is given.
 */
export function registerOfflineCopy() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    // Private windows and plain HTTP refuse workers. The site works without.
    navigator.serviceWorker.register(withBase('/sw.js')).catch(() => {});
  });
}
