import { describe, it, expect } from 'vitest';
import { buildPassword, characterSets, passwordBits } from './password';
import { BITS_PER_WORD, drawWords, numberBits } from './passphrase';
import { buildToken, tokenBits } from './token';
import { EFF_SHORT_WORDLIST } from './effShortWordlist';

const EVERYTHING = {
  upper: true,
  lower: true,
  numbers: true,
  symbols: true,
  symbolSet: 'all',
  avoidLookalikes: false,
};

describe('passwords', () => {
  it('draws from no set at all as an empty password', () => {
    expect(buildPassword([], 16)).toBe('');
    expect(passwordBits([], 16)).toBe(0);
  });

  it('removes every look-alike from every set', () => {
    const sets = characterSets({ ...EVERYTHING, avoidLookalikes: true });
    expect(sets).toHaveLength(4);
    expect(sets.join('')).not.toMatch(/[0O1lI|]/);
  });

  it('counts exactly the passwords that contain every set', () => {
    // Over {a, b} and {1}, length 2: a1 b1 1a 1b.
    expect(passwordBits(['ab', '1'], 2)).toBeCloseTo(Math.log2(4), 10);
    // One set has nothing to exclude.
    expect(passwordBits(['0123456789'], 8)).toBeCloseTo(8 * Math.log2(10), 10);
  });
});

describe('passphrases', () => {
  it('puts a single digit at the end of a word from the list', () => {
    const words = drawWords({ wordCount: 6, capitalize: false, number: true });
    const changed = words.filter((word) => !EFF_SHORT_WORDLIST.includes(word));

    expect(words).toHaveLength(6);
    expect(changed).toHaveLength(1);
    expect(EFF_SHORT_WORDLIST).toContain(changed[0].slice(0, -1));
    expect(changed[0]).toMatch(/\d$/);
  });

  it('adds up entropy from the words and the digit', () => {
    expect(BITS_PER_WORD).toBeCloseTo(10.34, 2);
    expect(numberBits(8)).toBeCloseTo(Math.log2(80), 10);
  });
});

describe('tokens', () => {
  it.each([
    ['hex', /^[0-9a-f]{40}$/, 160],
    ['base64', /^[A-Za-z0-9_-]{40}$/, 240],
    ['custom', /^[A-Za-z0-9]{40}$/, 40 * Math.log2(62)],
  ])('builds %s tokens from their own alphabet', (type, pattern, bits) => {
    expect(buildToken(type, 40)).toMatch(pattern);
    expect(tokenBits(type, 40)).toBeCloseTo(bits, 10);
  });

  it('counts only the random bits of a UUID', () => {
    expect(tokenBits('uuid', 32)).toBe(122);
  });
});
