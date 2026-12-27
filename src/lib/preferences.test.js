import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  getPreference,
  resetPreferences,
  subscribeToPreferences,
  updatePreference,
} from './preferences';
import { applyDisplay } from './display';

const KEY = 'strongroom_prefs_v1';

describe('preferences', () => {
  it('starts from the defaults the generators always had', () => {
    expect(getPreference('password')).toEqual({
      length: 16,
      upper: true,
      lower: true,
      numbers: true,
      symbols: true,
      symbolSet: 'common',
      customSymbols: '',
      avoidLookalikes: false,
    });
    expect(getPreference('passphrase')).toMatchObject({
      wordCount: 8,
      separator: ' ',
    });
    expect(getPreference('token')).toEqual({
      type: 'uuid',
      length: 32,
      count: 1,
    });
  });

  it('stores a change and leaves the other values alone', () => {
    updatePreference('password', { length: 24 });

    expect(getPreference('password')).toMatchObject({
      length: 24,
      upper: true,
    });
    expect(JSON.parse(localStorage.getItem(KEY)).password.length).toBe(24);
  });

  it('keeps the identity of sections that did not change', () => {
    const password = getPreference('password');

    updatePreference('display', { theme: 'night' });

    expect(getPreference('password')).toBe(password);
  });

  it.each([
    ['broken JSON', '{'],
    ['another type', '[1, 2]'],
    [
      'values out of range',
      JSON.stringify({
        password: { length: 9000, upper: 'yes', symbolSet: 'emoji' },
        token: { type: 'md5', length: 1.5, count: 1e6 },
      }),
    ],
  ])('falls back to the defaults for %s', (_name, raw) => {
    localStorage.setItem(KEY, raw);

    expect(getPreference('password')).toMatchObject({
      length: 16,
      upper: true,
      symbolSet: 'common',
      customSymbols: '',
    });
    expect(getPreference('token')).toEqual({
      type: 'uuid',
      length: 32,
      count: 1,
    });
  });

  it('tells listeners about changes here and in other tabs until they leave', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToPreferences(listener);

    updatePreference('token', { count: 5 });
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'unrelated' }));
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    resetPreferences();
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('still works for the visit when storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    vi.stubGlobal('localStorage', {
      getItem: blocked,
      setItem: blocked,
      removeItem: blocked,
      clear: () => {},
    });

    updatePreference('password', { length: 30 });
    expect(getPreference('password').length).toBe(30);
    resetPreferences();
    expect(getPreference('password').length).toBe(16);
  });
});

describe('boot script', () => {
  const source = fs.readFileSync(path.resolve('public/boot.js'), 'utf8');
  const root = document.documentElement;

  /** Runs the script as the browser does, with a given operating system. */
  function boot({ dark = false, reduced = false } = {}) {
    vi.stubGlobal('matchMedia', (query) => ({
      matches: query.includes('dark') ? dark : reduced,
      addEventListener() {},
      removeEventListener() {},
    }));
    delete root.dataset.theme;
    delete root.dataset.motion;
    new Function(source)();
    return { ...root.dataset };
  }

  it('survives a damaged entry', () => {
    localStorage.setItem(KEY, '{');
    expect(boot()).toEqual({ theme: 'day', motion: 'full' });
  });

  // The script cannot import the module, so the two are held together here.
  const systems = [
    { dark: false, reduced: false },
    { dark: true, reduced: true },
  ];
  const choices = ['system', 'day', 'night'].flatMap((theme) =>
    ['system', 'full', 'calm'].map((motion) => ({ theme, motion }))
  );
  it.each(
    systems.flatMap((system) => choices.map((choice) => [system, choice]))
  )('agrees with the application for %o and %o', (system, choice) => {
    updatePreference('display', choice);

    const booted = boot(system);
    applyDisplay(getPreference('display'));

    expect({ ...root.dataset }).toEqual(booted);
  });
});
