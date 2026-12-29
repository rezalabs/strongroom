import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { PasswordStrength } from './PasswordStrength';
import { renderWithProviders } from '../../test/renderWithProviders';

function typePassword(value) {
  fireEvent.change(screen.getByPlaceholderText('Type a password to test'), {
    target: { value },
  });
}

function metricValue(label) {
  return screen.getByText(label).nextElementSibling;
}

describe('PasswordStrength', () => {
  it('shows no strength panel before a password is typed', () => {
    renderWithProviders(<PasswordStrength />);

    expect(screen.queryByText('Length')).not.toBeInTheDocument();
    expect(screen.queryByText(/bits/)).not.toBeInTheDocument();
  });

  it('flags a common password and explains why', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('Password1!');

    expect(screen.getByText('Very Weak')).toBeInTheDocument();
    expect(
      screen.getByText('This is one of the most commonly used passwords.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Avoid passwords that appear on common-password lists.')
    ).toBeInTheDocument();
  });

  it('flags a keyboard pattern', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('poiuytr');

    expect(screen.getByText('Very Weak')).toBeInTheDocument();
    expect(
      screen.getByText('This password follows a keyboard pattern.')
    ).toBeInTheDocument();
  });

  it('flags repeated characters', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('jjjjjjjjjj');

    expect(screen.getByText('Very Weak')).toBeInTheDocument();
    expect(
      screen.getByText(
        'This password repeats characters or a block of characters.'
      )
    ).toBeInTheDocument();
  });

  it('flags a word with a year appended', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('hilltop2024');

    expect(screen.getByText('Weak')).toBeInTheDocument();
    expect(
      screen.getByText(
        'This password looks like a word with a year or number added.'
      )
    ).toBeInTheDocument();
  });

  it('rates a long multi-word passphrase as strong', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('CorrectHorseBatteryStaple');

    expect(screen.getByText('Strong')).toBeInTheDocument();
    expect(
      screen.getByText(
        'No obvious weaknesses detected. This is an estimate, not a guarantee.'
      )
    ).toBeInTheDocument();
  });

  it('matches the generator estimate for a recognized passphrase', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('acid acorn acre acts afar affix aged agent');
    expect(screen.getByText('83 bits')).toBeInTheDocument();
    expect(
      screen.getByText('Counted as 8 words from the EFF short wordlist.')
    ).toBeInTheDocument();

    typePassword('Acid-Acorn3-Acre-Acts-Afar-Affix-Aged-Agent');
    expect(screen.getByText('89 bits')).toBeInTheDocument();
  });

  it('explains that the pattern estimate can overrate word-based phrases', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('correct horse battery staple');

    expect(
      screen.getByText(
        /It reads characters, so it can overrate word-based phrases/
      )
    ).toBeInTheDocument();
  });

  it('reports the character classes present in the password', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('Abc1!');

    expect(metricValue('Length')).toHaveTextContent('5');
    expect(metricValue('Uppercase')).toHaveTextContent('Yes');
    expect(metricValue('Numbers')).toHaveTextContent('Yes');
    expect(metricValue('Symbols')).toHaveTextContent('Yes');
  });

  it('reports the character classes missing from the password', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('abcdef');

    expect(metricValue('Uppercase')).toHaveTextContent('No');
    expect(metricValue('Numbers')).toHaveTextContent('No');
    expect(metricValue('Symbols')).toHaveTextContent('No');
  });

  it('exposes the strength score through a progress bar', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('Password1!');

    expect(
      screen.getByRole('progressbar', {
        name: 'Estimated password strength',
      })
    ).toHaveAttribute('aria-valuenow', '1');
  });

  it('reveals and hides the password with the visibility toggle', () => {
    renderWithProviders(<PasswordStrength />);
    const input = screen.getByPlaceholderText('Type a password to test');

    expect(input).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input).toHaveAttribute('type', 'text');
    expect(
      screen.getByRole('button', { name: 'Hide password' })
    ).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('rests at zero before anything is typed', () => {
    renderWithProviders(<PasswordStrength />);

    const meter = screen.getByRole('progressbar');
    expect(meter).toHaveAttribute('aria-valuenow', '0');
    expect(meter).toHaveAttribute('aria-valuetext', 'Nothing typed yet');
  });

  it('puts the estimate in terms of guessing time', () => {
    renderWithProviders(<PasswordStrength />);

    typePassword('hilltop2024');

    expect(screen.getByText(/about 54 seconds of guessing/)).toHaveTextContent(
      '40 bits, or about 54 seconds of guessing at 10 billion tries a second.'
    );
  });
});
