/**
 * @typedef {Object} NoteItem
 * @property {number} id - Unix timestamp ID
 * @property {string} title - Note title
 * @property {string} content - Note content
 * @property {string} date - ISO date string
 */

/**
 * @typedef {Object} EncryptedPayload
 * @property {string} cipher - Base64-encoded ciphertext
 * @property {string} iv - Base64-encoded initialization vector
 * @property {string} salt - Salt used for key derivation
 */

/**
 * Validates that a value is a non-null object
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates a single note item
 * @param {unknown} item
 * @returns {item is NoteItem}
 */
function isValidNoteItem(item) {
  if (!isObject(item)) return false;
  return (
    typeof item.id === 'number' &&
    typeof item.title === 'string' &&
    typeof item.content === 'string' &&
    typeof item.date === 'string'
  );
}

/**
 * Validates and returns decrypted note data, or throws on mismatch
 * @param {unknown} data - Decrypted note data
 * @returns {NoteItem[]} Validated note items array
 * @throws {Error} If data does not match the expected notes schema
 */
export function validateNotesData(data) {
  if (!Array.isArray(data)) {
    throw new Error('Notes data is corrupted: expected an array');
  }
  for (let i = 0; i < data.length; i++) {
    if (!isValidNoteItem(data[i])) {
      throw new Error(`Notes data is corrupted: invalid item at index ${i}`);
    }
  }
  return data;
}

/**
 * Validates the encrypted storage envelope written by CryptoUtils.encrypt().
 * Used before importing a backup so malformed files are rejected without
 * touching the existing notes.
 * @param {unknown} value
 * @returns {value is EncryptedPayload}
 */
export function isEncryptedPayload(value) {
  if (!isObject(value)) return false;
  return (
    typeof value.cipher === 'string' &&
    typeof value.iv === 'string' &&
    typeof value.salt === 'string'
  );
}
