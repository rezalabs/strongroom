import { randomIndexes } from './random';

const ALPHABETS = {
  hex: '0123456789abcdef',
  base64: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  custom: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
};

/** A version 4 UUID has 128 bits, of which 6 are fixed by the format. */
const UUID_RANDOM_BITS = 122;

function buildUuid() {
  if (crypto.randomUUID) return crypto.randomUUID();

  // CSPRNG-based UUID v4 fallback for older browsers
  const rand = new Uint8Array(16);
  window.crypto.getRandomValues(rand);
  rand[6] = (rand[6] & 0x0f) | 0x40; // Version 4
  rand[8] = (rand[8] & 0x3f) | 0x80; // Variant 1
  // Each element holds two hex characters, so the 8-4-4-4-12 group
  // boundaries fall after 4, 6, 8 and 10 elements.
  const hex = Array.from(rand, (b) => b.toString(16).padStart(2, '0'));
  hex.splice(4, 0, '-');
  hex.splice(7, 0, '-');
  hex.splice(10, 0, '-');
  hex.splice(13, 0, '-');
  return hex.join('');
}

/**
 * @param {string} type - 'uuid', or a key of ALPHABETS
 * @param {number} length - Characters, ignored for a UUID
 * @returns {string}
 */
export function buildToken(type, length) {
  if (type === 'uuid') return buildUuid();
  const alphabet = ALPHABETS[type];
  return randomIndexes(length, alphabet.length)
    .map((index) => alphabet[index])
    .join('');
}

/**
 * @param {string} type
 * @param {number} length
 * @returns {number} Random bits in one token
 */
export function tokenBits(type, length) {
  return type === 'uuid'
    ? UUID_RANDOM_BITS
    : length * Math.log2(ALPHABETS[type].length);
}
