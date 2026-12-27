import { EFF_SHORT_WORDLIST } from './effShortWordlist';
import { randomIndexes } from './random';

export const BITS_PER_WORD = Math.log2(EFF_SHORT_WORDLIST.length);

const DIGITS = 10;

/**
 * Draws words for a passphrase. When a number is asked for, one random digit
 * goes on the end of one randomly chosen word, which satisfies sites that
 * insist on a digit and still leaves the words readable.
 * @param {{ wordCount: number, capitalize: boolean, number: boolean }} settings
 * @returns {string[]}
 */
export function drawWords({ wordCount, capitalize, number }) {
  const words = randomIndexes(wordCount, EFF_SHORT_WORDLIST.length).map(
    (index) => {
      const word = EFF_SHORT_WORDLIST[index];
      return capitalize ? word[0].toUpperCase() + word.slice(1) : word;
    }
  );
  if (number) {
    const [position] = randomIndexes(1, wordCount);
    const [digit] = randomIndexes(1, DIGITS);
    words[position] += digit;
  }
  return words;
}

/**
 * Bits added by the digit: its value and which word carries it. Capital
 * letters add nothing, because every word gets one.
 * @param {number} wordCount
 */
export function numberBits(wordCount) {
  return Math.log2(DIGITS * wordCount);
}
