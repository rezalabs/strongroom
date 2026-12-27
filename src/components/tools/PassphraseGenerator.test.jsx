import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { PassphraseGenerator } from './PassphraseGenerator';
import { renderWithProviders } from '../../test/renderWithProviders';
import { EFF_SHORT_WORDLIST } from '../../lib/effShortWordlist';

/**
 * Pins `getRandomValues` to a deterministic sequence so the generated words
 * are the first N entries of the EFF short wordlist.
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

function getPassphraseDisplay() {
  return screen.getByLabelText('Copy passphrase').parentElement;
}

describe('PassphraseGenerator', () => {
  it('uses the full 1296-word EFF short wordlist', () => {
    expect(EFF_SHORT_WORDLIST).toHaveLength(1296);
    expect(new Set(EFF_SHORT_WORDLIST).size).toBe(1296);
  });

  it('generates eight words separated by spaces by default', () => {
    stubRandomValues();
    renderWithProviders(<PassphraseGenerator />);

    expect(getPassphraseDisplay()).toHaveTextContent(
      'acid acorn acre acts afar affix aged agent'
    );
  });

  it('reports the entropy of the default word count', () => {
    stubRandomValues();
    renderWithProviders(<PassphraseGenerator />);

    expect(
      screen.getByText('About 83 bits of entropy (10.3 bits per word).')
    ).toBeInTheDocument();
  });

  it('regenerates the passphrase at the word count selected on the slider', () => {
    stubRandomValues();
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.change(screen.getByRole('slider'), { target: { value: '4' } });

    expect(getPassphraseDisplay()).toHaveTextContent('acid acorn acre acts');
    expect(
      screen.getByText('About 41 bits of entropy (10.3 bits per word).')
    ).toBeInTheDocument();
  });

  it('joins the words with the selected separator', () => {
    stubRandomValues();
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.click(screen.getByRole('radio', { name: 'Dash (-)' }));

    expect(getPassphraseDisplay()).toHaveTextContent(
      'acid-acorn-acre-acts-afar-affix-aged-agent'
    );
  });

  it('copies the passphrase and confirms with a toast', async () => {
    stubRandomValues();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.click(screen.getByLabelText('Copy passphrase'));

    expect(writeText).toHaveBeenCalledWith(
      'acid acorn acre acts afar affix aged agent'
    );
    expect(await screen.findByText('Passphrase copied')).toBeInTheDocument();
  });

  it('regenerates the passphrase and confirms with a toast when asked', () => {
    stubRandomValues();
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.click(screen.getByRole('button', { name: /New passphrase/ }));

    expect(screen.getByText('New passphrase drawn')).toBeInTheDocument();
  });

  it('capitalizes every word when asked', () => {
    stubRandomValues();
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Start each word with a capital' })
    );

    expect(getPassphraseDisplay()).toHaveTextContent(
      'Acid Acorn Acre Acts Afar Affix Aged Agent'
    );
  });

  it('adds one digit to one word and counts its entropy', () => {
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.click(
      screen.getByRole('checkbox', { name: 'Add a digit to one word' })
    );

    const phrase = getPassphraseDisplay().textContent;
    expect(phrase.match(/\d/g)).toHaveLength(1);
    expect(phrase).toMatch(/[a-z]\d( |$)/);
    expect(
      screen.getByText(
        'About 89 bits of entropy (10.3 bits per word, 6.3 for the number).'
      )
    ).toBeInTheDocument();
  });

  it('keeps the words when only the separator changes', () => {
    renderWithProviders(<PassphraseGenerator />);
    const words = getPassphraseDisplay().textContent.split(' ');

    fireEvent.click(screen.getByRole('radio', { name: 'Dot (.)' }));

    expect(getPassphraseDisplay().textContent).toBe(words.join('.'));
  });

  it('advises a longer phrase when the entropy is low', () => {
    renderWithProviders(<PassphraseGenerator />);

    fireEvent.change(screen.getByRole('slider'), { target: { value: '4' } });

    expect(screen.getByText(/Add a word or two/)).toBeInTheDocument();
  });
});
