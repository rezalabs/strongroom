import { describe, it, expect } from 'vitest';
import { compareChecksum } from './checksum';
import { describeGuessTime, formatBytes } from './format';
import { gaugePosition } from './passwordStrength';
import { ENGRAVING_SIZE, engravingPath } from './engravings';
import { TOOLS } from '../constants/dashboard';

describe('compareChecksum', () => {
  const digest = { hex: 'ab'.repeat(32), b64: 'q6urq6urq6s=' };
  const status = (expected) =>
    compareChecksum(expected, digest, 'SHA-256')?.status;

  it('has nothing to say about an empty field', () => {
    expect(compareChecksum('  ', digest, 'SHA-256')).toBeNull();
  });

  it('accepts hex in any case, base64, and a trailing file name', () => {
    expect(status(digest.hex)).toBe('match');
    expect(status(` ${digest.hex.toUpperCase()}  image.iso\n`)).toBe('match');
    expect(status(digest.b64)).toBe('match');
  });

  it('tells a wrong checksum from one of another algorithm', () => {
    expect(status('cd'.repeat(32))).toBe('mismatch');
    expect(status('ab')).toBe('mismatch');
    expect(compareChecksum('ab'.repeat(64), digest, 'SHA-256')).toEqual({
      status: 'other-algorithm',
      algorithm: 'SHA-512',
    });
  });
});

describe('format', () => {
  it.each([
    [0, '0 bytes'],
    [1023, '1023 bytes'],
    [1536, '1.5 KB'],
    [512 * 1024 ** 2, '512 MB'],
    [5000 * 1024 ** 3, '5000 GB'],
  ])('writes %d as %s', (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });

  it.each([
    [4, 'less than a second'],
    [40, 'about 54 seconds'],
    [50, 'about 15 hours'],
    [70, 'about a thousand years'],
    [300, 'more than a trillion years'],
  ])('describes %d bits of guessing', (bits, text) => {
    expect(describeGuessTime(bits)).toBe(text);
  });
});

describe('gaugePosition', () => {
  it('gives each verdict a quarter and never leaves the scale', () => {
    expect(gaugePosition(0)).toBe(0);
    expect(gaugePosition(28)).toBe(0.25);
    expect(gaugePosition(50)).toBe(0.5);
    expect(gaugePosition(80)).toBe(0.75);
    expect(gaugePosition(1000)).toBe(1);
  });
});

describe('engravings', () => {
  it('gives every tool a drawing of its own', () => {
    const paths = TOOLS.map((tool) => engravingPath(tool.engraving));

    expect(new Set(paths).size).toBe(TOOLS.length);
    paths.forEach((path) => expect(path).not.toMatch(/NaN|undefined/));
  });

  it('draws the same digest the same way and a changed digit differently', () => {
    const digest = '0123456789abcdef'.repeat(4);
    const drawn = engravingPath('board', digest);

    expect(engravingPath('board', digest)).toBe(drawn);
    expect(engravingPath('board', `${digest.slice(0, -1)}e`)).not.toBe(drawn);
  });

  it('has a distinct square for each of the 16 hex digits', () => {
    const squares = [...'0123456789abcdef'].map((digit) =>
      engravingPath('board', digit.repeat(64))
    );
    expect(new Set(squares).size).toBe(16);
  });

  it('keeps the board inside its drawing area', () => {
    const numbers = engravingPath('board')
      .match(/[\d.]+/g)
      .map(Number);
    expect(Math.max(...numbers)).toBeLessThanOrEqual(ENGRAVING_SIZE);
  });
});
