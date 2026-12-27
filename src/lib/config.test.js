import { describe, it, expect } from 'vitest';
import { CONFIG } from './config';

const NIST_MINIMUM_ITERATIONS = 100000;

describe('CONFIG security parameters', () => {
  it('pins the PBKDF2 iteration count used for encrypted storage', () => {
    expect(CONFIG.STORE_ITERATIONS).toBe(600000);
  });

  it('keeps the iteration count at or above the NIST minimum', () => {
    expect(CONFIG.STORE_ITERATIONS).toBeGreaterThanOrEqual(
      NIST_MINIMUM_ITERATIONS
    );
  });

  it('uses a whole-number iteration count', () => {
    expect(Number.isInteger(CONFIG.STORE_ITERATIONS)).toBe(true);
  });

  it('pins the hash algorithm to SHA-256', () => {
    expect(CONFIG.ALGORITHM).toBe('SHA-256');
  });

  it('exposes every configuration key without undefined values', () => {
    const requiredKeys = ['ALGORITHM', 'STORE_ITERATIONS'];

    requiredKeys.forEach((key) => {
      expect(CONFIG).toHaveProperty(key);
    });
    expect(Object.values(CONFIG)).not.toContain(undefined);
  });
});
