import { CONFIG } from './config';

/**
 * @typedef {Object} EncryptedData
 * @property {string} cipher - Base64-encoded encrypted data
 * @property {string} iv - Base64-encoded initialization vector
 * @property {string} salt - Salt used for key derivation
 */

/**
 * Bytes converted per String.fromCharCode call. Spreading a whole ciphertext
 * into one call can exceed the JavaScript engine's argument limit, so each
 * chunk is converted on its own.
 */
const BASE64_CHUNK_BYTES = 0x8000;

/**
 * Cryptographic utilities using Web Crypto API
 * Provides AES-GCM encryption/decryption with PBKDF2 key derivation
 */
export class CryptoUtils {
  /**
   * Derives a cryptographic key from password using PBKDF2
   * @param {string} password - User password
   * @param {string} salt - Salt for key derivation
   * @returns {Promise<CryptoKey>} Derived AES-GCM key
   */
  static async deriveKey(password, salt) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: enc.encode(salt),
        iterations: CONFIG.STORE_ITERATIONS,
        hash: CONFIG.ALGORITHM,
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts data using AES-GCM
   * @param {any} data - Data to encrypt (will be JSON stringified)
   * @param {string} password - Password for encryption
   * @param {string} salt - Salt for key derivation
   * @returns {Promise<EncryptedData>} Encrypted data with IV and salt
   */
  static async encrypt(data, password, salt) {
    const key = await this.deriveKey(password, salt);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const enc = new TextEncoder();

    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      enc.encode(JSON.stringify(data))
    );

    return {
      cipher: this.bufferToBase64(encrypted),
      iv: this.bufferToBase64(iv),
      salt: salt,
    };
  }

  /**
   * Decrypts data encrypted with encrypt()
   * @param {EncryptedData} encryptedObj - Encrypted data object
   * @param {string} password - Password used for encryption
   * @returns {Promise<any>} Decrypted data
   * @throws {Error} If password is incorrect or data is corrupted
   */
  static async decrypt(encryptedObj, password) {
    const { cipher, iv, salt } = encryptedObj;
    const key = await this.deriveKey(password, salt);

    try {
      const ivBuffer = this.base64ToBuffer(iv);
      const cipherBuffer = this.base64ToBuffer(cipher);

      // TypeScript types for Web Crypto API have limitations with Uint8Array
      const decrypted = await window.crypto.subtle.decrypt(
        // @ts-expect-error - Uint8Array is a valid BufferSource in all browsers
        { name: 'AES-GCM', iv: ivBuffer },
        key,
        cipherBuffer
      );

      const dec = new TextDecoder();
      return JSON.parse(dec.decode(decrypted));
    } catch {
      throw new Error('Incorrect password or corrupted data');
    }
  }

  /**
   * Converts ArrayBuffer to Base64 string
   * @param {ArrayBuffer | Uint8Array} buffer - Buffer to convert
   * @returns {string} Base64-encoded string
   */
  static bufferToBase64(buffer) {
    // Handle both ArrayBuffer and Uint8Array
    const bytes =
      buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = '';
    for (let start = 0; start < bytes.length; start += BASE64_CHUNK_BYTES) {
      binary += String.fromCharCode(
        ...bytes.subarray(start, start + BASE64_CHUNK_BYTES)
      );
    }
    return btoa(binary);
  }

  /**
   * Converts Base64 string to Uint8Array
   * @param {string} base64 - Base64-encoded string
   * @returns {Uint8Array} Decoded bytes
   */
  static base64ToBuffer(base64) {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
}
