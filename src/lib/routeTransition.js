/**
 * Joins the browser's View Transitions API to the router. The browser takes a
 * picture of the old page, waits for a promise, and animates to the new one;
 * the router commits the new page a moment after it is asked to navigate. The
 * layout calls settleRouteTransition from the commit that shows the new page.
 */
let settle = null;

/** Longest wait for a commit, so a failed navigation cannot freeze the page. */
const COMMIT_TIMEOUT_MS = 400;

export function settleRouteTransition() {
  settle?.();
  settle = null;
}

/**
 * @param {() => void} navigate - Starts the navigation
 * @returns {boolean} False when the browser has no view transitions
 */
export function startRouteTransition(navigate) {
  // The floor of supported browsers does not include this API.
  const page = /** @type {any} */ (document);
  if (!page.startViewTransition) return false;

  const transition = page.startViewTransition(
    () =>
      new Promise((resolve) => {
        settle = resolve;
        setTimeout(resolve, COMMIT_TIMEOUT_MS);
        navigate();
      })
  );
  // A second click skips the running transition and rejects these promises.
  // The navigation itself still happens, so there is nothing to report.
  const ignore = () => {};
  transition.ready.catch(ignore);
  transition.finished.catch(ignore);
  return true;
}
