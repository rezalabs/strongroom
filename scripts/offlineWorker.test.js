import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeOfflineWorker } from './offlineWorker';

describe('writeOfflineWorker', () => {
  let dir;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'strongroom-'));
    fs.mkdirSync(path.join(dir, 'assets'));
    for (const file of [
      'index.html',
      'privacy.html',
      'boot.js',
      'icon.svg',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'manifest.json',
      'robots.txt',
      'assets/index-abc.js',
      'assets/archivo-latin-wdth-normal-x.woff2',
      'assets/archivo-vietnamese-wdth-normal-x.woff2',
      'assets/ibm-plex-mono-latin-400-normal-x.woff',
    ]) {
      fs.writeFileSync(path.join(dir, file), file);
    }
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true });
  });

  const worker = () => {
    writeOfflineWorker(dir);
    return fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
  };
  const version = (source) => source.match(/PREFIX\}(\w+)`/)[1];

  it('lists what the application needs and nothing else', () => {
    const list = JSON.parse(worker().match(/FILES = (\[[^\]]*\])/)[1]);
    expect(list).toEqual([
      'assets/archivo-latin-wdth-normal-x.woff2',
      'assets/index-abc.js',
      'boot.js',
      'icon-192.png',
      'icon-512.png',
      'icon-maskable-512.png',
      'icon.svg',
      'index.html',
      'manifest.json',
    ]);
  });

  it('changes the version only when a file changes', () => {
    const first = version(worker());
    expect(version(worker())).toBe(first);

    fs.writeFileSync(path.join(dir, 'boot.js'), 'changed');
    expect(version(worker())).not.toBe(first);
  });
});
