import { describe, it, expect, vi, afterEach } from 'vitest';

/**
 * BASE_PATH and the site origin are read when the module loads, so each test
 * imports a fresh copy after stubbing the build-time environment.
 */
async function loadBasePath() {
  vi.resetModules();
  return import('./basePath');
}

describe('canonicalUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('returns the base-prefixed path when the build declares no site origin', async () => {
    vi.stubEnv('BASE_URL', '/strongroom/');
    vi.stubEnv('VITE_SITE_ORIGIN', '');
    const { canonicalUrl } = await loadBasePath();

    expect(canonicalUrl('/privacy')).toBe('/strongroom/privacy');
  });

  it('returns an absolute URL when the build declares the site origin', async () => {
    vi.stubEnv('BASE_URL', '/strongroom/');
    vi.stubEnv('VITE_SITE_ORIGIN', 'https://example.com');
    const { canonicalUrl } = await loadBasePath();

    expect(canonicalUrl('/privacy')).toBe(
      'https://example.com/strongroom/privacy'
    );
    expect(canonicalUrl('/')).toBe('https://example.com/strongroom/');
  });

  it('ignores a trailing slash on the declared origin', async () => {
    vi.stubEnv('BASE_URL', '/strongroom/');
    vi.stubEnv('VITE_SITE_ORIGIN', 'https://example.com/');
    const { canonicalUrl } = await loadBasePath();

    expect(canonicalUrl('/terms')).toBe('https://example.com/strongroom/terms');
  });

  it('builds the URL from the origin alone at the site root', async () => {
    vi.stubEnv('BASE_URL', '/');
    vi.stubEnv('VITE_SITE_ORIGIN', 'https://example.com');
    const { canonicalUrl } = await loadBasePath();

    expect(canonicalUrl('/')).toBe('https://example.com/');
    expect(canonicalUrl('/privacy')).toBe('https://example.com/privacy');
  });
});
