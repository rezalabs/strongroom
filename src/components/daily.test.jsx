import React from 'react';
import { describe, it, expect } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { useLocation } from 'react-router-dom';
import { QuickSwitcher } from './QuickSwitcher';
import { PasswordGenerator } from './tools/PasswordGenerator';
import { symbolsOnly } from '../lib/preferences';
import { renderWithProviders } from '../test/renderWithProviders';

const exact = () => screen.getByLabelText('Length, exact number');
const password = () =>
  screen.getByTitle('Copy to clipboard').previousElementSibling.textContent;

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

describe('typing an exact length', () => {
  it('applies on Enter, not on each keystroke', () => {
    renderWithProviders(<PasswordGenerator />);
    fireEvent.change(exact(), { target: { value: '2' } });
    expect(password()).toHaveLength(16);
    fireEvent.change(exact(), { target: { value: '20' } });
    fireEvent.keyDown(exact(), { key: 'Enter' });
    expect(password()).toHaveLength(20);
  });

  it('holds the number inside the allowed range', () => {
    renderWithProviders(<PasswordGenerator />);
    fireEvent.change(exact(), { target: { value: '999' } });
    fireEvent.blur(exact());
    expect(exact()).toHaveValue('64');
  });
});

describe('a list of your own symbols', () => {
  it('draws only the listed symbols', () => {
    renderWithProviders(<PasswordGenerator />);
    fireEvent.click(screen.getByLabelText('Only the ones I list'));
    fireEvent.change(screen.getByLabelText('Symbols the site accepts'), {
      target: { value: '#' },
    });
    expect(password()).toMatch(/^[A-Za-z0-9#]{16}$/);
    expect(password()).toContain('#');
  });

  it('can never hold letters, digits or spaces', () => {
    expect(symbolsOnly('hunter2 !!#')).toBe('!#');
  });
});

describe('keyboard', () => {
  it('draws a new password on Ctrl+Enter', () => {
    renderWithProviders(<PasswordGenerator />);
    const before = password();
    fireEvent.keyDown(window, { key: 'Enter', ctrlKey: true });
    expect(password()).not.toBe(before);
  });

  it('goes to a tool from Ctrl+K', async () => {
    renderWithProviders(
      <>
        <QuickSwitcher />
        <Where />
      </>
    );
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    const box = screen.getByRole('combobox');
    fireEvent.change(box, { target: { value: 'hash' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    await act(() => new Promise((resolve) => setTimeout(resolve)));
    expect(screen.getByTestId('where')).toHaveTextContent(
      '/tools/hash-generator'
    );
  });
});
