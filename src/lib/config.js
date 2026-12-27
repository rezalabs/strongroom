/**
 * @typedef {Object} AppConfig
 * @property {number} STORE_ITERATIONS - PBKDF2 iterations for encrypted storage (600k)
 * @property {string} ALGORITHM - Hash algorithm for key derivation
 */

/**
 * Application security configuration
 * Tuned for secure local encryption
 * @type {AppConfig}
 */
export const CONFIG = {
  STORE_ITERATIONS: 600000,
  ALGORITHM: 'SHA-256',
};
