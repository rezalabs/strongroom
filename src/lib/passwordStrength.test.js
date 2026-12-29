import { describe, it, expect } from 'vitest';
import { analyzePassword } from './passwordStrength';

const EIGHT_WORDS = 'acid acorn acre acts afar affix aged agent';
const STYLED_EIGHT_WORDS = 'Acid-Acorn3-Acre-Acts-Afar-Affix-Aged-Agent';
const BITS_PER_EFF_WORD = Math.log2(1296);

describe('analyzePassword', () => {
  it('estimates a recognized EFF passphrase by its words', () => {
    const analysis = analyzePassword(EIGHT_WORDS);

    expect(analysis.bits).toBeCloseTo(8 * BITS_PER_EFF_WORD, 10);
    expect(analysis.score).toBe(3);
    expect(analysis.passphraseWords).toBe(8);
  });

  it('counts the digit and ignores capitalization and separators', () => {
    const analysis = analyzePassword(STYLED_EIGHT_WORDS);

    expect(analysis.bits).toBeCloseTo(
      8 * BITS_PER_EFF_WORD + Math.log2(80),
      10
    );
    expect(analysis.score).toBe(3);
    expect(analysis.passphraseWords).toBe(8);
  });

  it('suggests another word for a short recognized passphrase', () => {
    const analysis = analyzePassword('acid acorn acre acts');

    expect(analysis.bits).toBeCloseTo(4 * BITS_PER_EFF_WORD, 10);
    expect(analysis.warning).toBeNull();
    expect(analysis.suggestions).toContain('Add a word or two.');
  });

  it('recognizes words in the EFF list that contain a hyphen', () => {
    const analysis = analyzePassword('acid-yo-yo-agent');

    expect(analysis.passphraseWords).toBe(3);
    expect(analysis.bits).toBeCloseTo(3 * BITS_PER_EFF_WORD, 10);
  });

  it('penalizes a recognized passphrase that repeats a block of words', () => {
    const analysis = analyzePassword('acid acid acid acid acid acid acid acid');

    expect(analysis.passphraseWords).toBe(8);
    expect(analysis.bits).toBeCloseTo(BITS_PER_EFF_WORD, 10);
    expect(analysis.score).toBe(0);
    expect(analysis.warning).toBe(
      'This password repeats characters or a block of characters.'
    );
  });

  it('keeps the pattern estimate for phrases outside the EFF wordlist', () => {
    const phrase = 'correct horse battery staple';
    const analysis = analyzePassword(phrase);

    expect(analysis.passphraseWords).toBeNull();
    expect(analysis.bits).toBeCloseTo(phrase.length * Math.log2(58), 10);
  });
});
