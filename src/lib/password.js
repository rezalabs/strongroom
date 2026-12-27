import { randomIndexes } from './random';

export const COMMON_SYMBOLS = '_-+=%^*';
const ALL_SYMBOLS = '!@#$%^&*()_+~`|}{[]:;?><,./-=';

/** Characters that are easy to misread for one another in most typefaces. */
const LOOKALIKES = /[0O1lI|]/g;

/**
 * Lists the character sets a password is drawn from, in display order.
 * @param {{ upper: boolean, lower: boolean, numbers: boolean, symbols: boolean, symbolSet: string, customSymbols?: string, avoidLookalikes: boolean }} settings
 * @returns {string[]}
 */
export function characterSets(settings) {
  const sets = [];
  if (settings.upper) sets.push('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  if (settings.lower) sets.push('abcdefghijklmnopqrstuvwxyz');
  if (settings.numbers) sets.push('0123456789');
  if (settings.symbols) {
    const symbols = {
      common: COMMON_SYMBOLS,
      all: ALL_SYMBOLS,
      custom: settings.customSymbols ?? '',
    };
    sets.push(symbols[settings.symbolSet]);
  }
  const usable = settings.avoidLookalikes
    ? sets.map((set) => set.replace(LOOKALIKES, ''))
    : sets;
  // An empty list of your own symbols must not count as a set to draw from.
  return usable.filter(Boolean);
}

/**
 * Builds a password that contains at least one character from every selected
 * set. One position per set is reserved so a site's composition rule cannot
 * reject a password this tool presented as satisfying the sets the user
 * checked, the remaining positions are filled from the union of the sets, and
 * the result is shuffled so the reserved characters do not sit in a fixed
 * order.
 * @param {string[]} sets - Character sets, in display order
 * @param {number} length - Total number of characters
 * @returns {string}
 */
export function buildPassword(sets, length) {
  if (sets.length === 0) return '';

  const union = sets.join('');
  const characters = sets.map((set) => {
    const [index] = randomIndexes(1, set.length);
    return set[index];
  });

  const filler = randomIndexes(length - sets.length, union.length).map(
    (index) => union[index]
  );
  const result = [...characters, ...filler];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const [j] = randomIndexes(1, i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result.join('');
}

/**
 * Entropy of a password from buildPassword, in bits. Every password that has
 * at least one character from each set can come out, so this counts them by
 * inclusion and exclusion: all strings over the union, minus those missing a
 * set. The draw is very slightly uneven over that space, which the interface
 * covers by saying "about".
 * @param {string[]} sets
 * @param {number} length
 * @returns {number}
 */
export function passwordBits(sets, length) {
  if (sets.length === 0) return 0;

  const total = sets.reduce((sum, set) => sum + set.length, 0);
  let share = 0;
  for (let mask = 0; mask < 2 ** sets.length; mask += 1) {
    let missing = 0;
    let sign = 1;
    sets.forEach((set, index) => {
      if (mask & (1 << index)) {
        missing += set.length;
        sign = -sign;
      }
    });
    share += sign * ((total - missing) / total) ** length;
  }
  return length * Math.log2(total) + Math.log2(share);
}
