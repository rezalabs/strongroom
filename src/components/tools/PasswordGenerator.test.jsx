import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { PasswordGenerator } from './PasswordGenerator';
import { renderWithProviders } from '../../test/renderWithProviders';

const COMMON_SYMBOLS = '_-+=%^*';
const ALL_SYMBOLS = '!@#$%^&*()_+~`|}{[]:;?><,./-=';
const MIN_LENGTH = 8;
const MAX_LENGTH = 64;

/**
 * Pins `getRandomValues` to a deterministic sequence so a generated password
 * depends only on the selected sets, never on real entropy.
 */
function stubRandomValues() {
  return vi
    .spyOn(window.crypto, 'getRandomValues')
    .mockImplementation((array) => {
      for (let index = 0; index < array.length; index++) {
        array[index] = index;
      }
      return array;
    });
}

function getPasswordDisplay() {
  return screen.getByTitle('Copy to clipboard').parentElement;
}

function currentPassword() {
  return getPasswordDisplay().textContent;
}

function disableCharacterSet(name) {
  fireEvent.click(screen.getByRole('checkbox', { name }));
}

function setLength(value) {
  fireEvent.change(screen.getByRole('slider'), {
    target: { value: String(value) },
  });
}

function generateAgain() {
  fireEvent.click(screen.getByRole('button', { name: /New password/ }));
}

/** Asserts that every character of the value belongs to the allowed sets. */
function expectOnlySets(value, sets) {
  const allowed = new Set(sets.join(''));
  const unexpected = [...value].filter((character) => !allowed.has(character));

  expect(unexpected).toEqual([]);
}

/** Asserts that the value contains at least one character of every set. */
function expectEverySet(value, sets) {
  sets.forEach((set) => {
    const found = [...value].some((character) => set.includes(character));
    expect(found).toBe(true);
  });
}

describe('PasswordGenerator', () => {
  it('generates the default length from every default character set', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    const password = currentPassword();

    expect(password).toHaveLength(16);
    expectEverySet(password, [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      'abcdefghijklmnopqrstuvwxyz',
      '0123456789',
      COMMON_SYMBOLS,
    ]);
  });

  it('regenerates the password at the length selected on the slider', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    setLength(MAX_LENGTH);

    expect(screen.getByLabelText('Length, exact number')).toHaveValue(
      String(MAX_LENGTH)
    );
    expect(currentPassword()).toHaveLength(MAX_LENGTH);
  });

  it('keeps at least one character of every selected set at the shortest length', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    setLength(MIN_LENGTH);

    const password = currentPassword();

    expect(password).toHaveLength(MIN_LENGTH);
    expectEverySet(password, [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      'abcdefghijklmnopqrstuvwxyz',
      '0123456789',
      COMMON_SYMBOLS,
    ]);
  });

  it('uses only the safe symbol set when every other set is disabled', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    disableCharacterSet('Uppercase (A-Z)');
    disableCharacterSet('Lowercase (a-z)');
    disableCharacterSet('Numbers (0-9)');

    expectOnlySets(currentPassword(), [COMMON_SYMBOLS]);
  });

  it('uses the full symbol set when All symbols is selected', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    disableCharacterSet('Uppercase (A-Z)');
    disableCharacterSet('Lowercase (a-z)');
    disableCharacterSet('Numbers (0-9)');
    fireEvent.click(screen.getByRole('radio', { name: 'All symbols' }));

    const password = currentPassword();

    expectOnlySets(password, [ALL_SYMBOLS]);
    expect(
      [...password].some((character) => !COMMON_SYMBOLS.includes(character))
    ).toBe(true);
  });

  it('leaves out a character set as soon as it is unchecked', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    disableCharacterSet('Numbers (0-9)');

    const password = currentPassword();

    expectOnlySets(password, [
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
      'abcdefghijklmnopqrstuvwxyz',
      COMMON_SYMBOLS,
    ]);
  });

  it('contains every selected set in each of twelve real draws', () => {
    renderWithProviders(<PasswordGenerator />);
    setLength(MIN_LENGTH);

    for (let draw = 0; draw < 12; draw += 1) {
      const password = currentPassword();
      expect(password).toHaveLength(MIN_LENGTH);
      expectEverySet(password, [
        'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        'abcdefghijklmnopqrstuvwxyz',
        '0123456789',
        COMMON_SYMBOLS,
      ]);
      generateAgain();
    }
  });

  it('shows a prompt instead of a password when every character set is disabled', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    disableCharacterSet('Uppercase (A-Z)');
    disableCharacterSet('Lowercase (a-z)');
    disableCharacterSet('Numbers (0-9)');
    disableCharacterSet(/^Symbols/);

    expect(
      screen.getByText('Switch on at least one character set')
    ).toBeInTheDocument();
    expect(screen.queryByTitle('Copy to clipboard')).not.toBeInTheDocument();

    generateAgain();
    expect(screen.queryByText('New password drawn')).not.toBeInTheDocument();
  });

  it('copies the generated password and confirms with a toast', async () => {
    stubRandomValues();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<PasswordGenerator />);
    const password = currentPassword();

    fireEvent.click(screen.getByTitle('Copy to clipboard'));

    expect(writeText).toHaveBeenCalledWith(password);
    expect(await screen.findByText('Password copied')).toBeInTheDocument();
  });

  it('regenerates the password and confirms with a toast when asked', () => {
    stubRandomValues();
    renderWithProviders(<PasswordGenerator />);

    generateAgain();

    expect(screen.getByText('New password drawn')).toBeInTheDocument();
    expect(currentPassword()).toHaveLength(16);
  });

  it('leaves out characters that look alike when asked', () => {
    renderWithProviders(<PasswordGenerator />);
    setLength(MAX_LENGTH);
    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Leave out look-alikes' })
    );

    for (let draw = 0; draw < 12; draw += 1) {
      expect(currentPassword()).not.toMatch(/[0O1lI|]/);
      generateAgain();
    }
  });

  it('keeps the password that was replaced within reach', () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<PasswordGenerator />);
    const first = currentPassword();

    generateAgain();
    fireEvent.click(
      screen.getByRole('button', { name: 'Copy earlier password 1' })
    );

    expect(writeText).toHaveBeenCalledWith(first);
  });

  it('remembers its settings for the next visit, but never a password', () => {
    const { unmount } = renderWithProviders(<PasswordGenerator />);
    setLength(24);
    disableCharacterSet('Symbols');
    const password = currentPassword();
    unmount();

    expect(
      JSON.stringify(localStorage.getItem('strongroom_prefs_v1'))
    ).not.toContain(password);
    renderWithProviders(<PasswordGenerator />);
    expect(currentPassword()).toHaveLength(24);
    expect(screen.getByRole('checkbox', { name: 'Symbols' })).not.toBeChecked();
  });

  it('states the entropy of the current settings', () => {
    renderWithProviders(<PasswordGenerator />);

    expect(screen.getByText(/About 97 bits of entropy/)).toBeInTheDocument();
  });
});
