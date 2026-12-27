import { defineConfig, configDefaults } from 'vitest/config';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { ROUTE_PATHS } from './src/constants/routes.js';
import { writeOfflineWorker } from './scripts/offlineWorker.js';

/** Placeholder in index.html replaced with the address of the built site. */
const SITE_URL_PLACEHOLDER = '__SITE_URL__';

/** The og:url tag, including its indentation and line break. */
const OG_URL_TAG = /^[ \t]*<meta property="og:url"[^>]*>[ \t]*\r?\n/m;

/**
 * GitHub Pages serves static files, so a path with no file answers with
 * status 404 even when the client-side router could render it. This plugin
 * writes the built index.html to a file for every real route (a request for
 * /how-it-works serves how-it-works.html with status 200) and to 404.html,
 * which Pages serves with status 404 for every other path. The router renders
 * its page-not-found view from that shell.
 */
function spaRouteShells() {
  let outDir;
  return {
    name: 'spa-route-shells',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const shell = path.join(outDir, 'index.html');
      copyFileSync(shell, path.join(outDir, '404.html'));

      for (const route of ROUTE_PATHS) {
        if (route === '/') continue;
        const routeFile = path.join(outDir, `${route.slice(1)}.html`);
        mkdirSync(path.dirname(routeFile), { recursive: true });
        copyFileSync(shell, routeFile);
      }
    },
  };
}

/**
 * Asks for the lettering font together with the stylesheet. The browser would
 * otherwise find it only after parsing the styles, and headings would change
 * width in front of the visitor.
 */
function preloadLettering() {
  let base = '/';
  return {
    name: 'preload-lettering',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const font = Object.keys(bundle).find((file) =>
          /archivo-latin-wdth-normal.*\.woff2$/.test(file)
        );
        if (!font)
          throw new Error('The Archivo font is missing from the build');
        return [
          {
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'font',
              type: 'font/woff2',
              href: `${base}${font}`,
              crossorigin: true,
            },
            injectTo: 'head-prepend',
          },
        ];
      },
    },
  };
}

/**
 * Writes the worker that lets the application open without a connection. It
 * lists the hashed file names of this build, so it can only be written once
 * they exist.
 */
function offlineCopy() {
  let outDir;
  return {
    name: 'offline-copy',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      writeOfflineWorker(outDir);
    },
  };
}

/**
 * Link previews and search engines read og:url from the built document
 * without running the application, so the address has to be in the HTML. A
 * fork or a self-hosted deployment serves a different origin, so the tag
 * follows the origin this build declares and is dropped when it declares
 * none, because naming another deployment's address is worse than naming
 * none.
 */
function socialMeta(siteOrigin) {
  let base = '/';
  return {
    name: 'social-meta',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml(html) {
      if (!html.includes(SITE_URL_PLACEHOLDER)) {
        throw new Error(
          `index.html is missing the ${SITE_URL_PLACEHOLDER} placeholder`
        );
      }
      return siteOrigin
        ? html.replaceAll(SITE_URL_PLACEHOLDER, `${siteOrigin}${base}`)
        : html.replace(OG_URL_TAG, '');
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteOrigin = (env.VITE_SITE_ORIGIN ?? '').replace(/\/$/, '');

  return {
    base: env.BASE_URL || '/',
    plugins: [
      react(),
      spaRouteShells(),
      offlineCopy(),
      preloadLettering(),
      socialMeta(siteOrigin),
    ],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
    server: {
      port: 21042,
      strictPort: true,
    },
    preview: {
      port: 23742,
      strictPort: true,
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      css: true,
      exclude: [...configDefaults.exclude, '**/.pi/**'],
      /**
       * Several files derive real PBKDF2 keys at 600,000 iterations, and Vitest
       * runs files in parallel, so a synchronous test can wait behind the CPU
       * work of another file. The default 5s limit fails under that contention.
       */
      testTimeout: 20000,
      hookTimeout: 20000,
    },
  };
});
