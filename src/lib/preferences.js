/**
 * Display choices and generator settings, remembered between visits. They
 * describe how the tools are set up and never contain a generated value, a
 * password, or any text the user typed, apart from a list of password
 * symbols that symbolsOnly reduces to punctuation.
 *
 * public/boot.js reads the same key before the first paint, so a change to
 * the key or to the `theme` and `motion` values has to be made in both files.
 */
const PREFERENCES_KEY = 'strongroom_prefs_v1';

export const PASSWORD_LENGTH = { min: 8, max: 64, initial: 16 };
/** Above this many characters a password is shown in smaller type. */
export const LONG_PASSWORD = PASSWORD_LENGTH.max / 2;

export const PASSPHRASE_WORDS = { min: 4, max: 12, initial: 8 };
export const TOKEN_LENGTH = { min: 8, max: 128, initial: 32 };
export const TOKEN_COUNTS = [1, 5, 10, 25];

/** Each rule returns the stored value when it is usable and the default otherwise. */
const oneOf = (allowed) => (value) =>
  allowed.includes(value) ? value : allowed[0];
const flag = (initial) => (value) =>
  typeof value === 'boolean' ? value : initial;
const within =
  ({ min, max, initial }) =>
  (value) =>
    Number.isInteger(value) && value >= min && value <= max ? value : initial;

/**
 * Keeps punctuation only, once each. Whatever is typed or stored here, it
 * cannot hold a word or a password.
 * @param {unknown} value
 * @returns {string}
 */
export function symbolsOnly(value) {
  if (typeof value !== 'string') return '';
  const punctuation = value.match(/[!-/:-@[-`{-~]/g) ?? [];
  return [...new Set(punctuation)].join('');
}

const SCHEMA = {
  display: {
    theme: oneOf(['system', 'day', 'night']),
    motion: oneOf(['system', 'full', 'calm']),
  },
  password: {
    length: within(PASSWORD_LENGTH),
    upper: flag(true),
    lower: flag(true),
    numbers: flag(true),
    symbols: flag(true),
    symbolSet: oneOf(['common', 'all', 'custom']),
    customSymbols: symbolsOnly,
    avoidLookalikes: flag(false),
  },
  passphrase: {
    wordCount: within(PASSPHRASE_WORDS),
    separator: oneOf([' ', '-', '_', '.']),
    capitalize: flag(false),
    number: flag(false),
  },
  notes: {
    grace: flag(false),
  },
  token: {
    type: oneOf(['uuid', 'hex', 'base64', 'custom']),
    length: within(TOKEN_LENGTH),
    count: oneOf(TOKEN_COUNTS),
  },
};

/**
 * Builds a complete set of preferences from whatever was stored, so an edited
 * or outdated entry can never put a tool into a state it does not support.
 * @param {any} stored
 * @returns {Record<string, any>}
 */
function sanitize(stored) {
  return Object.fromEntries(
    Object.entries(SCHEMA).map(([section, rules]) => [
      section,
      Object.fromEntries(
        Object.entries(rules).map(([name, rule]) => [
          name,
          rule(stored?.[section]?.[name]),
        ])
      ),
    ])
  );
}

const listeners = new Set();
let lastRaw = null;
let current = sanitize(null);

/** Used when storage is unavailable, so settings still last for the visit. */
let memoryRaw = null;

function readRaw() {
  try {
    return localStorage.getItem(PREFERENCES_KEY);
  } catch {
    return memoryRaw;
  }
}

function parse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Returns the current preferences. A section keeps its identity until one of
 * its own values changes, because the generators draw a new value whenever
 * their settings object changes and must not do so when, say, the theme does.
 * @returns {Record<string, any>}
 */
function getPreferences() {
  const raw = readRaw();
  if (raw === lastRaw) return current;

  const next = sanitize(raw ? parse(raw) : null);
  for (const section of Object.keys(next)) {
    if (JSON.stringify(next[section]) === JSON.stringify(current[section])) {
      next[section] = current[section];
    }
  }
  lastRaw = raw;
  current = next;
  return current;
}

/** @param {string} section */
export function getPreference(section) {
  return getPreferences()[section];
}

function write(raw) {
  memoryRaw = raw;
  try {
    if (raw === null) localStorage.removeItem(PREFERENCES_KEY);
    else localStorage.setItem(PREFERENCES_KEY, raw);
  } catch {
    // Storage is blocked or full. memoryRaw carries the change for this visit.
  }
  listeners.forEach((listener) => listener());
}

/**
 * @param {string} section
 * @param {Record<string, any>} changes
 */
export function updatePreference(section, changes) {
  const preferences = getPreferences();
  write(
    JSON.stringify({
      ...preferences,
      [section]: { ...preferences[section], ...changes },
    })
  );
}

/** Returns every setting to its default and removes the stored entry. */
export function resetPreferences() {
  write(null);
}

/** @param {() => void} listener */
export function subscribeToPreferences(listener) {
  // The storage event reports changes made in other tabs of the same site.
  const handleStorage = (event) => {
    if (event.key === PREFERENCES_KEY || event.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
}
