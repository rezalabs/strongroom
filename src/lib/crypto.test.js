import { describe, it, expect } from 'vitest';
import { CryptoUtils } from './crypto';

const PASSWORD = 'test-password-123';
const SALT = 'test-salt-456';
const PAYLOAD = { message: 'Hello, World!', number: 42 };
const AES_GCM_IV_BYTES = 12;
const GCM_TAG_BYTES = 16;
const CORRUPTION_MESSAGE = 'Incorrect password or corrupted data';
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;

const encode = (value) => new TextEncoder().encode(value);
const decode = (value) => new TextDecoder().decode(value);

/**
 * Encrypts with an already derived key so a test can isolate how the key
 * material, rather than the CryptoUtils wrapper, behaves.
 */
async function encryptWithKey(key, plaintext) {
  const iv = new Uint8Array(AES_GCM_IV_BYTES);
  const cipher = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encode(plaintext)
  );
  return { iv, cipher };
}

async function decryptWithKey(key, iv, cipher) {
  const plain = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    cipher
  );
  return decode(plain);
}

describe('CryptoUtils.deriveKey', () => {
  it('derives a non-extractable AES-GCM key with a 256-bit length', async () => {
    const key = await CryptoUtils.deriveKey(PASSWORD, SALT);

    expect(key.type).toBe('secret');
    expect(key.extractable).toBe(false);
    expect(key.algorithm).toEqual({ name: 'AES-GCM', length: 256 });
    expect(key.usages).toEqual(['encrypt', 'decrypt']);
  });

  it('derives the same key material for identical password and salt', async () => {
    const first = await CryptoUtils.deriveKey(PASSWORD, SALT);
    const second = await CryptoUtils.deriveKey(PASSWORD, SALT);
    const { iv, cipher } = await encryptWithKey(first, 'deterministic');

    expect(await decryptWithKey(second, iv, cipher)).toBe('deterministic');
  });

  it('derives key material that cannot decrypt data from a different password', async () => {
    const alpha = await CryptoUtils.deriveKey('alpha-password', SALT);
    const beta = await CryptoUtils.deriveKey('beta-password', SALT);
    const { iv, cipher } = await encryptWithKey(alpha, 'secret');

    await expect(decryptWithKey(beta, iv, cipher)).rejects.toThrow();
  });

  it('derives key material that cannot decrypt data from a different salt', async () => {
    const saltA = await CryptoUtils.deriveKey(PASSWORD, 'salt-a');
    const saltB = await CryptoUtils.deriveKey(PASSWORD, 'salt-b');
    const { iv, cipher } = await encryptWithKey(saltA, 'secret');

    await expect(decryptWithKey(saltB, iv, cipher)).rejects.toThrow();
  });

  it.each([
    ['an empty password', '', SALT],
    ['an empty salt', PASSWORD, ''],
    ['a unicode password', 'пароль🔒', SALT],
    ['a 1000 character password', 'a'.repeat(1000), SALT],
    ['a 1000 character salt', PASSWORD, 'salt'.repeat(250)],
  ])('derives a usable key from %s', async (_label, password, salt) => {
    const key = await CryptoUtils.deriveKey(password, salt);
    const { iv, cipher } = await encryptWithKey(key, 'boundary-value');

    expect(await decryptWithKey(key, iv, cipher)).toBe('boundary-value');
  });
});

describe('CryptoUtils.encrypt', () => {
  it('returns a base64 cipher, a 12-byte base64 IV, and the supplied salt', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);
    const plaintextBytes = encode(JSON.stringify(PAYLOAD));

    expect(Object.keys(encrypted).sort()).toEqual(['cipher', 'iv', 'salt']);
    expect(encrypted.salt).toBe(SALT);
    expect(encrypted.cipher).toMatch(BASE64_PATTERN);
    expect(encrypted.iv).toMatch(BASE64_PATTERN);
    expect(CryptoUtils.base64ToBuffer(encrypted.iv)).toHaveLength(
      AES_GCM_IV_BYTES
    );
    expect(CryptoUtils.base64ToBuffer(encrypted.cipher)).toHaveLength(
      plaintextBytes.length + GCM_TAG_BYTES
    );
  });

  it('uses a distinct IV for every encryption of the same payload', async () => {
    const [first, second] = await Promise.all([
      CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT),
      CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT),
    ]);

    expect(first.iv).not.toBe(second.iv);
    expect(CryptoUtils.base64ToBuffer(first.iv)).toHaveLength(AES_GCM_IV_BYTES);
    expect(CryptoUtils.base64ToBuffer(second.iv)).toHaveLength(
      AES_GCM_IV_BYTES
    );
  });

  it('encrypts different payloads into independently decryptable ciphertexts', async () => {
    const [first, second] = await Promise.all([
      CryptoUtils.encrypt({ data: 1 }, PASSWORD, SALT),
      CryptoUtils.encrypt({ data: 2 }, PASSWORD, SALT),
    ]);

    expect(first.cipher).not.toBe(second.cipher);
    await expect(CryptoUtils.decrypt(first, PASSWORD)).resolves.toEqual({
      data: 1,
    });
    await expect(CryptoUtils.decrypt(second, PASSWORD)).resolves.toEqual({
      data: 2,
    });
  });

  it('keeps the salt that was supplied by the caller', async () => {
    const encrypted = await CryptoUtils.encrypt(
      PAYLOAD,
      PASSWORD,
      'custom-salt'
    );

    expect(encrypted.salt).toBe('custom-salt');
  });
});

describe('CryptoUtils decrypt roundtrip', () => {
  it('roundtrips a plain object', async () => {
    const data = { user: 'john', age: 30, active: true };
    const encrypted = await CryptoUtils.encrypt(data, PASSWORD, SALT);

    await expect(CryptoUtils.decrypt(encrypted, PASSWORD)).resolves.toEqual(
      data
    );
  });

  it('roundtrips a mixed array', async () => {
    const data = [1, 2, 3, 'four', { five: 5 }];
    const encrypted = await CryptoUtils.encrypt(data, PASSWORD, SALT);

    await expect(CryptoUtils.decrypt(encrypted, PASSWORD)).resolves.toEqual(
      data
    );
  });

  it.each([
    ['an empty string', ''],
    ['an empty array', []],
    ['an empty object', {}],
    ['zero', 0],
    ['false', false],
    ['null', null],
  ])('roundtrips %s', async (_label, data) => {
    const encrypted = await CryptoUtils.encrypt(data, PASSWORD, SALT);

    await expect(CryptoUtils.decrypt(encrypted, PASSWORD)).resolves.toEqual(
      data
    );
  });

  it('roundtrips a unicode payload', async () => {
    const data = { message: 'Hello 世界 🌍', accent: 'café' };
    const encrypted = await CryptoUtils.encrypt(data, PASSWORD, SALT);

    await expect(CryptoUtils.decrypt(encrypted, PASSWORD)).resolves.toEqual(
      data
    );
  });

  it('roundtrips a 100 KB payload', async () => {
    const data = { body: 'x'.repeat(100 * 1024) };
    const encrypted = await CryptoUtils.encrypt(data, PASSWORD, SALT);

    await expect(CryptoUtils.decrypt(encrypted, PASSWORD)).resolves.toEqual(
      data
    );
  });

  it('survives re-encryption of decrypted data under a new password', async () => {
    const data = { secret: 'preserved data', count: 100 };
    const first = await CryptoUtils.encrypt(data, 'password1', 'salt1');
    const decrypted = await CryptoUtils.decrypt(first, 'password1');
    const second = await CryptoUtils.encrypt(decrypted, 'password2', 'salt2');

    await expect(CryptoUtils.decrypt(second, 'password2')).resolves.toEqual(
      data
    );
  });

  it('roundtrips a deeply nested object', async () => {
    const data = {
      user: {
        name: 'John',
        email: 'john@example.com',
        roles: ['admin', 'user'],
        settings: { theme: 'dark', notifications: true },
      },
      created: '2024-01-01T00:00:00.000Z',
      tags: ['important', 'verified'],
    };
    const encrypted = await CryptoUtils.encrypt(data, PASSWORD, SALT);

    await expect(CryptoUtils.decrypt(encrypted, PASSWORD)).resolves.toEqual(
      data
    );
  });
});

describe('CryptoUtils.decrypt failure paths', () => {
  it('rejects the wrong password with the documented error', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);

    await expect(
      CryptoUtils.decrypt(encrypted, 'wrong-password')
    ).rejects.toThrow(CORRUPTION_MESSAGE);
  });

  it('rejects a tampered ciphertext', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);
    const tampered = {
      ...encrypted,
      cipher: `${encrypted.cipher.slice(0, -5)}xxxxx`,
    };

    await expect(CryptoUtils.decrypt(tampered, PASSWORD)).rejects.toThrow(
      CORRUPTION_MESSAGE
    );
  });

  it('rejects a tampered IV', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);
    const tampered = {
      ...encrypted,
      iv: `${encrypted.iv.slice(0, -1)}X`,
    };

    await expect(CryptoUtils.decrypt(tampered, PASSWORD)).rejects.toThrow(
      CORRUPTION_MESSAGE
    );
  });

  it('rejects a ciphertext shorter than the GCM tag', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);
    const truncated = {
      ...encrypted,
      cipher: CryptoUtils.bufferToBase64(new Uint8Array(8)),
    };

    await expect(CryptoUtils.decrypt(truncated, PASSWORD)).rejects.toThrow(
      CORRUPTION_MESSAGE
    );
  });

  it('rejects a payload without a cipher field', async () => {
    const { cipher: _cipher, ...withoutCipher } = await CryptoUtils.encrypt(
      PAYLOAD,
      PASSWORD,
      SALT
    );

    await expect(CryptoUtils.decrypt(withoutCipher, PASSWORD)).rejects.toThrow(
      CORRUPTION_MESSAGE
    );
  });

  it('rejects a payload without an iv field', async () => {
    const { iv: _iv, ...withoutIv } = await CryptoUtils.encrypt(
      PAYLOAD,
      PASSWORD,
      SALT
    );

    await expect(CryptoUtils.decrypt(withoutIv, PASSWORD)).rejects.toThrow(
      CORRUPTION_MESSAGE
    );
  });

  it('rejects a payload without a salt field', async () => {
    const { salt: _salt, ...withoutSalt } = await CryptoUtils.encrypt(
      PAYLOAD,
      PASSWORD,
      SALT
    );

    await expect(CryptoUtils.decrypt(withoutSalt, PASSWORD)).rejects.toThrow(
      CORRUPTION_MESSAGE
    );
  });

  it('rejects a cipher that is not valid base64', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);

    await expect(
      CryptoUtils.decrypt(
        { ...encrypted, cipher: '***not-base64***' },
        PASSWORD
      )
    ).rejects.toThrow(CORRUPTION_MESSAGE);
  });

  it('rejects an IV that is not valid base64', async () => {
    const encrypted = await CryptoUtils.encrypt(PAYLOAD, PASSWORD, SALT);

    await expect(
      CryptoUtils.decrypt({ ...encrypted, iv: '***not-base64***' }, PASSWORD)
    ).rejects.toThrow(CORRUPTION_MESSAGE);
  });

  it('rejects a null payload with a TypeError', async () => {
    await expect(CryptoUtils.decrypt(null, PASSWORD)).rejects.toThrow(
      TypeError
    );
  });

  it('rejects a string payload with the documented error', async () => {
    await expect(
      CryptoUtils.decrypt('ciphertext-as-a-string', PASSWORD)
    ).rejects.toThrow(CORRUPTION_MESSAGE);
  });
});

describe('CryptoUtils base64 helpers', () => {
  it('encodes known bytes to the expected base64 string', () => {
    const bytes = new Uint8Array([72, 101, 108, 108, 111]);

    expect(CryptoUtils.bufferToBase64(bytes)).toBe('SGVsbG8=');
  });

  it('decodes a known base64 string to the expected bytes', () => {
    expect(Array.from(CryptoUtils.base64ToBuffer('SGVsbG8='))).toEqual([
      72, 101, 108, 108, 111,
    ]);
  });

  it('roundtrips an empty buffer', () => {
    const buffer = new Uint8Array([]);

    expect(CryptoUtils.bufferToBase64(buffer)).toBe('');
    expect(CryptoUtils.base64ToBuffer('')).toEqual(buffer);
  });

  it('roundtrips a single byte', () => {
    const buffer = new Uint8Array([42]);

    expect(
      CryptoUtils.base64ToBuffer(CryptoUtils.bufferToBase64(buffer))
    ).toEqual(buffer);
  });

  it('roundtrips all 256 byte values', () => {
    const buffer = new Uint8Array(256);
    for (let i = 0; i < 256; i++) buffer[i] = i;

    expect(
      CryptoUtils.base64ToBuffer(CryptoUtils.bufferToBase64(buffer))
    ).toEqual(buffer);
  });

  it('roundtrips a 10000-byte buffer', () => {
    const buffer = new Uint8Array(10000);
    for (let i = 0; i < buffer.length; i++) buffer[i] = (i * 17) % 256;

    expect(
      CryptoUtils.base64ToBuffer(CryptoUtils.bufferToBase64(buffer))
    ).toEqual(buffer);
  });

  it('roundtrips a buffer larger than the engine argument limit', () => {
    const buffer = new Uint8Array(256 * 1024);
    for (let i = 0; i < buffer.length; i++) buffer[i] = (i * 17) % 256;

    expect(
      CryptoUtils.base64ToBuffer(CryptoUtils.bufferToBase64(buffer))
    ).toEqual(buffer);
  });

  it('accepts an ArrayBuffer input', () => {
    const buffer = new Uint8Array([1, 2, 3]).buffer;

    expect(CryptoUtils.bufferToBase64(buffer)).toBe('AQID');
  });

  it('encodes only the bytes covered by a typed array view', () => {
    const backing = new Uint8Array([0, 1, 2, 3]);

    expect(CryptoUtils.bufferToBase64(backing.subarray(1, 3))).toBe('AQI=');
  });

  it('throws instead of returning garbage for invalid base64 input', () => {
    let thrown;
    try {
      CryptoUtils.base64ToBuffer('***not-base64***');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeDefined();
    expect(thrown.name).toBe('InvalidCharacterError');
  });
});
