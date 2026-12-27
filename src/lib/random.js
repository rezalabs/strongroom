/**
 * Source of uniformly distributed 32-bit values. Reducing such a value with
 * `% range` skews the result toward the start of the range unless `range`
 * divides 2^32, so a value is accepted only below the largest multiple of the
 * range that fits in 32 bits, and rejected values are drawn again.
 */
const UINT32_RANGE = 0x100000000;

/**
 * Returns `count` uniformly distributed integers in [0, range).
 * @param {number} count - Number of values to return
 * @param {number} range - Exclusive upper bound, as an integer from 1 to 2^32
 * @returns {number[]} Drawn values, in order
 */
export function randomIndexes(count, range) {
  if (!Number.isInteger(range) || range < 1 || range > UINT32_RANGE) {
    throw new RangeError('range must be an integer from 1 to 2^32');
  }
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError('count must be a non-negative integer');
  }

  const limit = Math.floor(UINT32_RANGE / range) * range;
  const values = new Uint32Array(Math.max(count, 1));
  const indexes = [];

  while (indexes.length < count) {
    window.crypto.getRandomValues(values);
    for (let i = 0; i < values.length && indexes.length < count; i++) {
      const value = values[i];
      if (value < limit) {
        indexes.push(value % range);
      }
    }
  }

  return indexes;
}
