import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTE_PATHS } from './routes';
import { TOOLS } from './dashboard';

const SITEMAP_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../public/sitemap.xml'
);
const SITE_URL = 'https://rezalabs.github.io/strongroom';

function sitemapLocations() {
  const document = new DOMParser().parseFromString(
    fs.readFileSync(SITEMAP_FILE, 'utf8'),
    'application/xml'
  );
  return [...document.getElementsByTagName('loc')].map((loc) =>
    loc.textContent.trim()
  );
}

describe('ROUTE_PATHS', () => {
  it('lists each path once, starting with a slash and without a trailing one', () => {
    expect(new Set(ROUTE_PATHS).size).toBe(ROUTE_PATHS.length);
    ROUTE_PATHS.forEach((route) => {
      expect(route).toMatch(/^\//);
      if (route !== '/') expect(route).not.toMatch(/\/$/);
    });
  });

  it('holds exactly one tool route for every tool on the dashboard', () => {
    const toolRoutes = ROUTE_PATHS.filter((route) =>
      route.startsWith('/tools/')
    );

    expect(toolRoutes.sort()).toEqual(
      TOOLS.map((tool) => `/tools/${tool.id}`).sort()
    );
  });

  it('matches the sitemap, so no served page is missing and no missing page is listed', () => {
    const expected = ROUTE_PATHS.map((route) =>
      route === '/' ? `${SITE_URL}/` : `${SITE_URL}${route}`
    );

    expect(sitemapLocations().sort()).toEqual(expected.sort());
  });
});
