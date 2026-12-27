import { describe, it, expect } from 'vitest';
import { chunkValue } from './chunkValue';

describe('chunkValue', () => {
  it('cuts a value into fixed-size pieces with the remainder last', () => {
    expect(chunkValue('abcdefghij', 4)).toEqual(['abcd', 'efgh', 'ij']);
  });

  it('returns no pieces for an empty value', () => {
    expect(chunkValue('', 4)).toEqual([]);
  });
});
