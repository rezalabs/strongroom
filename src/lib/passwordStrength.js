import { COMMON_PASSWORDS } from './commonPasswords';
import { EFF_SHORT_WORDLIST } from './effShortWordlist';
import { BITS_PER_WORD, numberBits } from './passphrase';

/**
 * @typedef {Object} PasswordAnalysis
 * @property {number} score - 0 (very weak) to 3 (strong)
 * @property {string} label - Human-readable verdict
 * @property {number} bits - Estimated entropy in bits
 * @property {string | null} warning - Most important detected weakness
 * @property {string[]} suggestions - Actionable improvements
 * @property {{lowercase: boolean, uppercase: boolean, numbers: boolean, symbols: boolean}} classes
 * @property {number | null} passphraseWords - Recognized EFF passphrase word count, or null
 */

/** Characters commonly substituted for letters in passwords. */
const LEET_SUBSTITUTIONS = {
  0: 'o',
  1: 'i',
  3: 'e',
  4: 'a',
  5: 's',
  7: 't',
  8: 'b',
  9: 'g',
  '@': 'a',
  $: 's',
  '!': 'i',
  '+': 't',
};

/** Keyboard rows used to detect patterns such as qwerty and asdf. */
const KEYBOARD_ROWS = [
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
  '1234567890',
  'qazwsxedc',
  'wsxedcrfv',
  'zaq12wsx',
];

const COMMON_RANK = new Map(
  COMMON_PASSWORDS.map((password, index) => [password, index + 1])
);

const EFF_WORDS = new Set(EFF_SHORT_WORDLIST);
const MAX_WORD_LENGTH = Math.max(
  ...EFF_SHORT_WORDLIST.map((word) => word.length)
);
const MIN_PASSPHRASE_WORDS = 2;
const PASSPHRASE_SEPARATORS = new Set([' ', '-', '_', '.']);

const MIN_CONTAINED_COMMON_LENGTH = 5;
const MIN_SEQUENCE_LENGTH = 3;
const MIN_KEYBOARD_LENGTH = 4;
const WORD_WITH_SUFFIX = /^[a-z]{6,10}\d{1,4}$/;
const MAX_SUGGESTIONS = 3;

const BANDS = [
  { max: 28, score: 0, label: 'Very Weak' },
  { max: 50, score: 1, label: 'Weak' },
  { max: 80, score: 2, label: 'Good' },
  { max: Infinity, score: 3, label: 'Strong' },
];

/** @type {Record<string, string>} */
const WARNINGS = {
  common: 'This is one of the most commonly used passwords.',
  'common-word': 'This password contains a commonly used word.',
  repeated: 'This password repeats characters or a block of characters.',
  sequence: 'This password follows a predictable sequence.',
  keyboard: 'This password follows a keyboard pattern.',
  'word-year': 'This password looks like a word with a year or number added.',
};

/**
 * Strips everything but letters and digits, lowercased.
 * @param {string} value
 * @returns {string}
 */
function stripSymbols(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Folds common letter substitutions so that "p@ssw0rd" is compared against
 * the common-password list as "password". Symbols and digits that act as
 * letters are mapped first, then everything else is stripped.
 * @param {string} value
 * @returns {string}
 */
function foldLeet(value) {
  let mapped = '';
  for (const character of value.toLowerCase()) {
    mapped += LEET_SUBSTITUTIONS[character] ?? character;
  }
  return stripSymbols(mapped);
}

/**
 * Reads a passphrase made from the EFF short wordlist, optionally with every
 * word capitalized and one trailing digit, and returns its words. Any other
 * value falls through to the character-pattern estimate.
 * @param {string} value
 * @returns {{ words: string[], hasNumber: boolean } | null}
 */
function parseEffPassphrase(value) {
  const words = [];
  let hasNumber = false;
  let index = 0;

  while (index < value.length) {
    let wordEnd = -1;
    let word = '';
    for (
      let end = Math.min(value.length, index + MAX_WORD_LENGTH);
      end > index;
      end--
    ) {
      const raw = value.slice(index, end);
      const lower = raw.toLowerCase();
      if (!EFF_WORDS.has(lower)) continue;
      const capitalized = lower[0].toUpperCase() + lower.slice(1);
      if (raw !== lower && raw !== capitalized) continue;
      wordEnd = end;
      word = lower;
      break;
    }
    if (wordEnd === -1) return null;
    index = wordEnd;
    words.push(word);

    if (index < value.length && /[0-9]/.test(value[index])) {
      if (hasNumber) return null;
      hasNumber = true;
      index += 1;
    }

    if (index === value.length) break;
    if (!PASSPHRASE_SEPARATORS.has(value[index])) return null;
    index += 1;
    if (index === value.length) return null;
  }

  return words.length >= MIN_PASSPHRASE_WORDS ? { words, hasNumber } : null;
}

/**
 * Finds the smallest block of words that repeats to form the whole list.
 * @param {string[]} words
 * @returns {number}
 */
function smallestWordPeriod(words) {
  for (let period = 1; period <= words.length / 2; period++) {
    if (words.length % period !== 0) continue;
    if (words.every((word, index) => word === words[index % period])) {
      return period;
    }
  }
  return words.length;
}

/**
 * @param {string} value
 * @returns {number}
 */
function characterPool(value) {
  let pool = 0;
  if (/[a-z]/.test(value)) pool += 26;
  if (/[A-Z]/.test(value)) pool += 26;
  if (/[0-9]/.test(value)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(value)) pool += 32;
  return pool;
}

/**
 * @param {string} value
 * @returns {{lowercase: boolean, uppercase: boolean, numbers: boolean, symbols: boolean}}
 */
function characterClasses(value) {
  return {
    lowercase: /[a-z]/.test(value),
    uppercase: /[A-Z]/.test(value),
    numbers: /[0-9]/.test(value),
    symbols: /[^a-zA-Z0-9]/.test(value),
  };
}

/**
 * Finds the smallest block that repeats to form the whole value.
 * Returns the value length when no repetition exists.
 * @param {string} value
 * @returns {number}
 */
function smallestPeriod(value) {
  for (let period = 1; period <= value.length / 2; period++) {
    if (value.length % period !== 0) continue;
    if (value.slice(0, period).repeat(value.length / period) === value) {
      return period;
    }
  }
  return value.length;
}

/**
 * Counts how many characters belong to ascending or descending runs
 * (abc, 987, ...). Each run of length n contributes n - 1.
 * @param {string} value
 * @returns {number}
 */
function sequencePenalty(value) {
  let penalty = 0;
  let run = 1;

  for (let index = 1; index <= value.length; index++) {
    const previous = value.charCodeAt(index - 1);
    const current = index < value.length ? value.charCodeAt(index) : NaN;
    const difference = current - previous;

    if (difference === 1 || difference === -1) {
      run += 1;
    } else {
      if (run >= MIN_SEQUENCE_LENGTH) penalty += run - 1;
      run = 1;
    }
  }

  return penalty;
}

/**
 * Length of the longest common substring between two strings.
 * @param {string} first
 * @param {string} second
 * @returns {number}
 */
function longestCommonSubstring(first, second) {
  let longest = 0;
  const previous = new Array(second.length + 1).fill(0);

  for (let i = 1; i <= first.length; i++) {
    let diagonal = 0;
    for (let j = 1; j <= second.length; j++) {
      const saved = previous[j];
      if (first[i - 1] === second[j - 1]) {
        const length = diagonal + 1;
        previous[j] = length;
        if (length > longest) longest = length;
      } else {
        previous[j] = 0;
      }
      diagonal = saved;
    }
  }

  return longest;
}

/**
 * Penalty for the longest keyboard-row run found in the value.
 * @param {string} value
 * @returns {number}
 */
function keyboardPenalty(value) {
  let longest = 0;

  for (const row of KEYBOARD_ROWS) {
    longest = Math.max(
      longest,
      longestCommonSubstring(value, row),
      longestCommonSubstring(value, [...row].reverse().join(''))
    );
  }

  return longest >= MIN_KEYBOARD_LENGTH ? longest - 1 : 0;
}

/**
 * @param {string} normalized
 * @returns {string | null}
 */
function findContainedCommon(normalized) {
  if (normalized.length < MIN_CONTAINED_COMMON_LENGTH) return null;

  for (const password of COMMON_PASSWORDS) {
    if (
      password.length >= MIN_CONTAINED_COMMON_LENGTH &&
      normalized.includes(password)
    ) {
      return password;
    }
  }

  return null;
}

/**
 * @param {string[]} items
 * @returns {string}
 */
function joinList(items) {
  if (items.length === 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

/**
 * @param {number} bits
 * @returns {{score: number, label: string}}
 */
function bandFor(bits) {
  for (const band of BANDS) {
    if (bits < band.max) {
      return { score: band.score, label: band.label };
    }
  }
  return { score: 3, label: 'Strong' };
}

/** Bits at which the gauge is full; anything beyond is past worrying about. */
const GAUGE_FULL_BITS = 128;

/**
 * Places an estimate on a gauge that gives every verdict the same width.
 * @param {number} bits
 * @returns {number} From 0 at the start of the first band to 1 at the end of the last
 */
export function gaugePosition(bits) {
  let lower = 0;
  for (const band of BANDS) {
    const upper = Math.min(band.max, GAUGE_FULL_BITS);
    if (bits < upper) {
      return (band.score + (bits - lower) / (upper - lower)) / BANDS.length;
    }
    lower = upper;
  }
  return 1;
}

/**
 * @param {string[]} issues
 * @returns {string | null}
 */
function warningFor(issues) {
  for (const issue of issues) {
    const warning = WARNINGS[issue];
    if (warning) return warning;
  }
  return null;
}

/**
 * @param {string} value
 * @param {number} bits
 * @param {string[]} issues
 * @param {{lowercase: boolean, uppercase: boolean, numbers: boolean, symbols: boolean}} classes
 * @returns {string[]}
 */
function buildSuggestions(value, bits, issues, classes) {
  /** @type {string[]} */
  const suggestions = [];

  if (issues.includes('common')) {
    suggestions.push('Avoid passwords that appear on common-password lists.');
  }
  if (issues.includes('common-word')) {
    suggestions.push('Avoid common words inside your password.');
  }
  if (issues.includes('repeated')) {
    suggestions.push('Avoid repeated characters and repeated blocks.');
  }
  if (issues.includes('sequence')) {
    suggestions.push('Avoid sequential characters such as abc or 123.');
  }
  if (issues.includes('keyboard')) {
    suggestions.push('Avoid keyboard patterns such as qwerty.');
  }
  if (issues.includes('word-year')) {
    suggestions.push('Avoid adding a year or a short number to a single word.');
  }
  if (value.length < 12) {
    suggestions.push('Use at least 12 characters.');
  }

  const missing = [];
  if (!classes.uppercase) missing.push('uppercase letters');
  if (!classes.lowercase) missing.push('lowercase letters');
  if (!classes.numbers) missing.push('numbers');
  if (!classes.symbols) missing.push('symbols');
  if (missing.length > 0 && missing.length < 4 && bits < 80) {
    suggestions.push(`Add ${joinList(missing)}.`);
  }

  if (suggestions.length === 0) {
    suggestions.push(
      bits >= 80
        ? 'No obvious weaknesses detected. This is an estimate, not a guarantee.'
        : 'Use 16 or more characters for a wider safety margin.'
    );
  }

  return suggestions.slice(0, MAX_SUGGESTIONS);
}

/**
 * @param {number} bits
 * @returns {string[]}
 */
function passphraseSuggestions(bits) {
  if (bits >= 80) {
    return [
      'No obvious weaknesses detected. This is an estimate, not a guarantee.',
    ];
  }
  return ['Add a word or two.'];
}

/**
 * Estimates password strength from length, character variety, a
 * common-password list, and predictable patterns. The result is a heuristic,
 * not a guarantee, and is intended to catch obviously weak passwords.
 * @param {string} password
 * @returns {PasswordAnalysis}
 */
export function analyzePassword(password) {
  const classes = characterClasses(password);

  if (!password) {
    return {
      score: 0,
      label: 'None',
      bits: 0,
      warning: null,
      suggestions: [],
      classes,
      passphraseWords: null,
    };
  }

  const passphrase = parseEffPassphrase(password);
  if (passphrase) {
    const wordCount = passphrase.words.length;
    const period = smallestWordPeriod(passphrase.words);
    const repeated = period < wordCount;
    const countedWords = repeated ? period : wordCount;
    const bits =
      countedWords * BITS_PER_WORD +
      (passphrase.hasNumber ? numberBits(countedWords) : 0);
    const { score, label } = bandFor(bits);
    return {
      score,
      label,
      bits,
      warning: repeated ? WARNINGS.repeated : null,
      suggestions: passphraseSuggestions(bits),
      classes,
      passphraseWords: wordCount,
    };
  }

  const length = password.length;
  const pool = characterPool(password);
  const normalized = stripSymbols(password);
  const folded = foldLeet(password);
  const baseBits = length * Math.log2(pool);

  /** @type {string[]} */
  const issues = [];
  let bits = baseBits;

  const commonRank =
    COMMON_RANK.get(password.toLowerCase()) ??
    COMMON_RANK.get(normalized) ??
    COMMON_RANK.get(folded);
  if (commonRank) {
    bits = Math.min(bits, 4 + Math.log2(commonRank + 1));
    issues.push('common');
  } else if (findContainedCommon(normalized) || findContainedCommon(folded)) {
    bits = Math.min(bits, 20);
    issues.push('common-word');
  }

  const period = smallestPeriod(password);
  if (period < length) {
    bits = Math.min(
      bits,
      period * Math.log2(pool) + Math.log2(length / period)
    );
    issues.push('repeated');
  }

  const sequences = sequencePenalty(normalized);
  const keyboard = keyboardPenalty(normalized);
  const patternPenalty = Math.max(sequences, keyboard);
  if (patternPenalty > 0) {
    bits = Math.min(
      bits,
      Math.max(1, length - patternPenalty) * Math.log2(pool)
    );
    issues.push(keyboard >= sequences ? 'keyboard' : 'sequence');
  }

  if (WORD_WITH_SUFFIX.test(normalized)) {
    bits = Math.min(bits, 40);
    issues.push('word-year');
  }

  const { score, label } = bandFor(bits);

  return {
    score,
    label,
    bits,
    warning: warningFor(issues),
    suggestions: buildSuggestions(password, bits, issues, classes),
    classes,
    passphraseWords: null,
  };
}
