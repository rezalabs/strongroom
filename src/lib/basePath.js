/**
 * Deployment base path without a trailing slash: an empty string at the site
 * root, or a prefix such as "/strongroom" on GitHub Pages. Vite sets
 * BASE_URL from the `base` option at build time.
 */
export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

/**
 * Site origin without a trailing slash, such as "https://example.com", set
 * through VITE_SITE_ORIGIN at build time. Empty when the deployment does not
 * declare one, as in development and self-hosted builds.
 */
const SITE_ORIGIN = (import.meta.env.VITE_SITE_ORIGIN ?? '').replace(/\/$/, '');

/**
 * Prefixes an app-absolute path with the deployment base path, for URLs the
 * router does not manage, such as canonical links.
 * @param {string} path - Path starting with "/"
 * @returns {string}
 */
export function withBase(path) {
  return `${BASE_PATH}${path}`;
}

/**
 * Builds the canonical URL of a page. It is absolute when the build declares
 * the site origin, because search engines resolve relative canonical links
 * less reliably, and a path with the base prefix otherwise.
 * @param {string} path - Path starting with "/"
 * @returns {string}
 */
export function canonicalUrl(path) {
  return `${SITE_ORIGIN}${withBase(path)}`;
}
