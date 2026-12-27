import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const TEMPLATE = path.join(import.meta.dirname, 'sw.js');

/**
 * Files the application needs to run. Fonts are limited to the Latin subset
 * the interface is written in; the browser asks for the others only when a
 * page uses their characters, and falls back to a system font offline.
 */
const NEEDED = [
  /^index\.html$/,
  /^boot\.js$/,
  /^icon(?:-[a-z0-9-]+)?\.(?:svg|png)$/,
  /^manifest\.json$/,
  /^assets\/.+\.(js|css)$/,
  /^assets\/.+-latin-(wdth|\d+)-normal-.+\.woff2$/,
];

/**
 * Writes dist/sw.js with the list of files this build produced. The version
 * is a hash of their contents, so a build that changes nothing leaves the
 * stored copy in place and any other build replaces it.
 * @param {string} outDir
 */
export function writeOfflineWorker(outDir) {
  const files = readdirSync(outDir, { recursive: true })
    .map((file) => String(file).split(path.sep).join('/'))
    .filter((file) => NEEDED.some((pattern) => pattern.test(file)))
    .sort();

  const hash = createHash('sha256');
  for (const file of files) {
    hash.update(file).update(readFileSync(path.join(outDir, file)));
  }
  const template = readFileSync(TEMPLATE, 'utf8');
  hash.update(template);

  writeFileSync(
    path.join(outDir, 'sw.js'),
    template
      .replace('__VERSION__', hash.digest('hex').slice(0, 12))
      .replace('__FILES__', JSON.stringify(files, null, 2))
  );
}
