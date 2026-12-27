import { describe, it, expect } from 'vitest';
import { isEncryptedPayload, validateNotesData } from './notes';

const noteItem = (overrides = {}) => ({
  id: 1700000000000,
  title: 'Recovery codes',
  content: 'one two three',
  date: '2024-01-01T00:00:00.000Z',
  ...overrides,
});

describe('validateNotesData', () => {
  it('returns the validated array unchanged when every item matches the notes schema', () => {
    const items = [noteItem(), noteItem({ id: 2, title: 'Second note' })];

    expect(validateNotesData(items)).toBe(items);
  });

  it('accepts an empty notes list', () => {
    expect(validateNotesData([])).toEqual([]);
  });

  it('accepts notes that carry extra properties', () => {
    const items = [noteItem({ pinned: true })];

    expect(validateNotesData(items)).toEqual([
      {
        id: 1700000000000,
        title: 'Recovery codes',
        content: 'one two three',
        date: '2024-01-01T00:00:00.000Z',
        pinned: true,
      },
    ]);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'not-notes'],
    ['a plain object', { notes: [] }],
    ['a number', 42],
    ['a boolean', true],
  ])('throws when the decrypted value is %s', (_label, value) => {
    expect(() => validateNotesData(value)).toThrow(
      new Error('Notes data is corrupted: expected an array')
    );
  });

  it('reports the index of an invalid note', () => {
    const items = [noteItem(), noteItem({ content: undefined })];

    expect(() => validateNotesData(items)).toThrow(
      new Error('Notes data is corrupted: invalid item at index 1')
    );
  });

  it.each([
    ['a string id', { id: '1' }],
    ['a numeric title', { title: 9 }],
    ['a missing content', { content: undefined }],
    ['a numeric date', { date: 1700000000000 }],
    ['a null item', null],
  ])('rejects a note with %s', (_label, overrides) => {
    const item =
      overrides === null ? null : noteItem(/** @type {object} */ (overrides));

    expect(() => validateNotesData([item])).toThrow(
      new Error('Notes data is corrupted: invalid item at index 0')
    );
  });

  it('does not mutate the array when validation fails', () => {
    const items = [noteItem(), { id: 'bad' }];

    expect(() => validateNotesData(items)).toThrow();
    expect(items).toEqual([noteItem(), { id: 'bad' }]);
  });
});

describe('isEncryptedPayload', () => {
  const payload = {
    cipher: 'cipher-text',
    iv: 'initialization-vector',
    salt: 'salt-value',
  };

  it('accepts a complete encrypted payload', () => {
    expect(isEncryptedPayload(payload)).toBe(true);
  });

  it('accepts extra properties on the envelope', () => {
    expect(isEncryptedPayload({ ...payload, version: 1 })).toBe(true);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'payload'],
    ['an array', []],
    ['a missing cipher', { iv: 'iv', salt: 'salt' }],
    ['a missing iv', { cipher: 'cipher', salt: 'salt' }],
    ['a missing salt', { cipher: 'cipher', iv: 'iv' }],
    ['a numeric cipher', { ...payload, cipher: 1 }],
    ['a null iv', { ...payload, iv: null }],
    ['an object salt', { ...payload, salt: {} }],
  ])('rejects %s', (_label, value) => {
    expect(isEncryptedPayload(value)).toBe(false);
  });
});
