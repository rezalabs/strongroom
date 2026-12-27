/** Hex digits in the digest of each supported algorithm. */
const HEX_LENGTHS = { 'SHA-256': 64, 'SHA-384': 96, 'SHA-512': 128 };

const HEX = /^[0-9a-f]+$/i;

/**
 * @typedef {Object} ChecksumResult
 * @property {'match' | 'mismatch' | 'other-algorithm'} status
 * @property {string} [algorithm] - The algorithm the checksum belongs to, when it is another one
 */

/**
 * Compares a published checksum with a computed digest. Checksum files put
 * the file name after the digest, so only the first word is compared.
 * @param {string} expected - Checksum as pasted by the user
 * @param {{ hex: string, b64: string }} digest
 * @param {string} algorithm - Algorithm that produced the digest
 * @returns {ChecksumResult | null} Null when nothing was pasted
 */
export function compareChecksum(expected, digest, algorithm) {
  const [value] = expected.trim().split(/\s+/);
  if (!value) return null;
  if (value === digest.b64 || value.toLowerCase() === digest.hex) {
    return { status: 'match' };
  }
  if (HEX.test(value)) {
    const other = Object.keys(HEX_LENGTHS).find(
      (name) => name !== algorithm && HEX_LENGTHS[name] === value.length
    );
    if (other) return { status: 'other-algorithm', algorithm: other };
  }
  return { status: 'mismatch' };
}
