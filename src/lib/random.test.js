import { describe, it, expect, vi } from 'vitest';
import { randomIndexes } from './random';

/** The largest 32-bit value, which a range of 3 rejects as out of range. */
const LAST_UINT32 = 0xffffffff;

describe('randomIndexes', () => {
  it('returns the requested number of values inside the range', () => {
    const indexes = randomIndexes(64, 92);

    expect(indexes).toHaveLength(64);
    for (const index of indexes) {
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(92);
    }
  });

  it('returns no values when no count is requested', () => {
    expect(randomIndexes(0, 92)).toEqual([]);
  });

  it('redraws a value that would skew the distribution', () => {
    const draws = [LAST_UINT32, 1, 2, 0];
    let nextDraw = 0;
    const getRandomValues = vi
      .spyOn(window.crypto, 'getRandomValues')
      .mockImplementation((values) => {
        for (let i = 0; i < values.length; i++) {
          values[i] = draws[nextDraw++] ?? 0;
        }
        return values;
      });

    expect(randomIndexes(3, 3)).toEqual([1, 2, 0]);
    expect(getRandomValues).toHaveBeenCalledTimes(2);
  });

  it.each([0, -1, 1.5, 2 ** 32 + 1])(
    'rejects an invalid range of %s',
    (range) => {
      expect(() => randomIndexes(1, range)).toThrow(RangeError);
    }
  );

  it.each([-1, 1.5])('rejects an invalid count of %s', (count) => {
    expect(() => randomIndexes(count, 10)).toThrow(RangeError);
  });
});
