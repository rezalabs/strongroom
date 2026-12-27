/**
 * Every address the application serves as a real page, relative to the
 * deployment base path. The build writes a static HTML file for each one so a
 * static host answers it with status 200, and the sitemap lists each one. Any
 * other address is a missing page.
 */
export const ROUTE_PATHS = [
  '/',
  '/how-it-works',
  '/privacy',
  '/terms',
  '/tools/password-generator',
  '/tools/passphrase-generator',
  '/tools/password-strength',
  '/tools/hash-generator',
  '/tools/token-generator',
  '/tools/encryption-tool',
  '/tools/secure-notes',
];
