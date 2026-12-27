import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { TokenGenerator } from './TokenGenerator';
import { renderWithProviders } from '../../test/renderWithProviders';

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const HEX_ALPHABET = '0123456789abcdef';
const URL_SAFE_BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const ALPHANUMERIC_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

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

function getToken() {
  return screen.getByRole('textbox', { name: 'Token' }).value;
}

function selectType(value) {
  fireEvent.change(screen.getByRole('combobox'), { target: { value } });
}

function setLength(value) {
  fireEvent.change(screen.getByRole('slider'), {
    target: { value: String(value) },
  });
}

describe('TokenGenerator', () => {
  it('generates a version 4 UUID by default', () => {
    renderWithProviders(<TokenGenerator />);

    expect(getToken()).toMatch(UUID_V4_PATTERN);
  });

  it('generates a hex token of the selected length', () => {
    stubRandomValues();
    renderWithProviders(<TokenGenerator />);

    selectType('hex');
    setLength(8);

    expect(getToken()).toBe(HEX_ALPHABET.slice(0, 8));
  });

  it('generates a URL safe base64 token covering the full alphabet', () => {
    stubRandomValues();
    renderWithProviders(<TokenGenerator />);

    selectType('base64');
    setLength(64);

    expect(getToken()).toBe(URL_SAFE_BASE64_ALPHABET);
  });

  it('generates an alphanumeric token that wraps after the digits', () => {
    stubRandomValues();
    renderWithProviders(<TokenGenerator />);

    selectType('custom');
    setLength(64);

    expect(getToken()).toBe(`${ALPHANUMERIC_ALPHABET}AB`);
  });

  it('falls back to a generated UUID when randomUUID is unavailable', () => {
    Object.defineProperty(window.crypto, 'randomUUID', {
      value: undefined,
      configurable: true,
    });
    try {
      stubRandomValues();
      renderWithProviders(<TokenGenerator />);

      expect(getToken()).toBe('00010203-0405-4607-8809-0a0b0c0d0e0f');
    } finally {
      delete window.crypto.randomUUID;
    }
  });

  it('copies the token and confirms with a toast', async () => {
    stubRandomValues();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<TokenGenerator />);

    selectType('hex');
    setLength(8);
    fireEvent.click(screen.getByTitle('Copy to clipboard'));

    expect(writeText).toHaveBeenCalledWith(HEX_ALPHABET.slice(0, 8));
    expect(await screen.findByText('Token copied')).toBeInTheDocument();
  });

  it('regenerates the token and confirms with a toast when asked', () => {
    stubRandomValues();
    renderWithProviders(<TokenGenerator />);

    fireEvent.click(screen.getByRole('button', { name: /New token/ }));

    expect(screen.getByText('New token drawn')).toBeInTheDocument();
  });

  it('draws a batch and copies it one token per line', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<TokenGenerator />);

    fireEvent.click(screen.getByRole('radio', { name: '5' }));
    const list = screen.getByText('5 tokens').parentElement.nextElementSibling;
    const tokens = Array.from(list.children, (item) => item.textContent);
    expect(tokens).toHaveLength(5);
    expect(new Set(tokens).size).toBe(5);
    tokens.forEach((token) => expect(token).toMatch(UUID_V4_PATTERN));

    fireEvent.click(screen.getByRole('button', { name: 'Copy all' }));
    expect(writeText).toHaveBeenCalledWith(tokens.join('\n'));

    fireEvent.click(screen.getByRole('button', { name: 'Copy token 2' }));
    expect(writeText).toHaveBeenLastCalledWith(tokens[1]);
  });

  it('states how many bits of a token are random', () => {
    renderWithProviders(<TokenGenerator />);
    expect(screen.getByText('122 random bits')).toBeInTheDocument();

    selectType('hex');
    expect(screen.getByText('128 random bits')).toBeInTheDocument();
  });
});
