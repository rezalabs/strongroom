import { afterEach, beforeEach, vi } from 'vitest';
import { cleanup, configure } from '@testing-library/react';
import '@testing-library/jest-dom';

/**
 * Encrypting and unlocking run the real 600,000-iteration PBKDF2 derivation,
 * which can exceed the default 1000ms wait of findBy and waitFor when the
 * machine is busy: a heavily loaded run has taken over three seconds for a
 * single derivation. The bound stays below the configured test timeout, so a
 * genuinely missing element still fails the test.
 */
configure({ asyncUtilTimeout: 8000 });

/**
 * The suite exercises the real Web Crypto API supplied by the runtime.
 * Substituting a fake `crypto.subtle` here would let every AES-GCM, PBKDF2,
 * and digest test pass without any cryptography happening, so a missing
 * implementation is a hard failure instead of something to paper over.
 */
if (typeof globalThis.crypto?.subtle?.encrypt !== 'function') {
  throw new Error(
    'Test environment is missing crypto.subtle. Run the suite on Node.js 22.12+ or 24+ with the jsdom environment.'
  );
}

/**
 * Minimal Storage implementation used only when the environment does not
 * provide one. It implements the full Storage surface so tests can rely on
 * `length` and `key()` as well as the accessor methods.
 * @returns {Storage}
 */
function createStorage() {
  const store = new Map();

  return {
    get length() {
      return store.size;
    },
    key(index) {
      const keys = Array.from(store.keys());
      return index >= 0 && index < keys.length ? keys[index] : null;
    },
    getItem(key) {
      const normalized = String(key);
      return store.has(normalized) ? store.get(normalized) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
  };
}

/**
 * Install the Storage implementation unconditionally. Reading the runtime's
 * `localStorage` global first would trigger Node's experimental Storage
 * getter, which emits a warning and yields `undefined`.
 */
const storage = createStorage();
Object.defineProperty(globalThis, 'localStorage', {
  value: storage,
  writable: true,
  configurable: true,
});

/**
 * jsdom does not implement the Clipboard API. Individual tests spy on
 * `navigator.clipboard.writeText` to assert what was copied, so this default
 * stub only needs to be a resolvable no-op.
 */
if (!globalThis.navigator.clipboard) {
  Object.defineProperty(globalThis.navigator, 'clipboard', {
    value: {
      writeText: async () => {},
      readText: async () => '',
    },
    writable: true,
    configurable: true,
  });
}

/**
 * jsdom renders the dialog element but does not implement its methods. This
 * covers what the Dialog component relies on; the focus trap and the inert
 * page behind it come from the browser and are not simulated.
 */
HTMLDialogElement.prototype.showModal ??= function showModal() {
  this.setAttribute('open', '');
  this.querySelector('button, input')?.focus();
};
HTMLDialogElement.prototype.close ??= function close() {
  this.removeAttribute('open');
};

beforeEach(() => {
  globalThis.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  globalThis.localStorage.clear();
});
