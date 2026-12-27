import React from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, screen, within, waitFor } from '@testing-library/react';
import { HowItWorks } from './HowItWorks';
import { renderWithProviders } from '../test/renderWithProviders';

function renderPage() {
  return renderWithProviders(<HowItWorks />);
}

describe('HowItWorks', () => {
  it('renders the page heading and opens with the answer', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { name: 'How It Works & Security Model' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('We never see, store, or transmit your data.')
    ).toBeInTheDocument();
  });

  it('sets a unique document title and a self-referencing canonical URL', async () => {
    renderPage();

    await waitFor(() => {
      expect(document.title).toBe('How It Works & Security Model');
    });
    expect(
      document.head.querySelector('link[rel="canonical"]')
    ).toHaveAttribute('href', '/how-it-works');
  });

  it('links each tool it describes to that tool page', () => {
    renderPage();

    const toolLinks = [
      ['Password Generator', '/tools/password-generator'],
      ['Passphrase Generator', '/tools/passphrase-generator'],
      ['Password Strength', '/tools/password-strength'],
      ['Secure Notes', '/tools/secure-notes'],
      ['Encryption Tool', '/tools/encryption-tool'],
    ];

    toolLinks.forEach(([name, href]) => {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', href);
    });
  });

  it('links the privacy policy and the source repository from the body', () => {
    renderPage();

    expect(
      screen.getByRole('link', { name: 'Privacy Policy' })
    ).toHaveAttribute('href', '/privacy');
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/rezalabs/strongroom'
    );
  });

  it('provides a jump list whose anchors target real sections', () => {
    const { container } = renderPage();

    const toc = screen.getByRole('navigation', { name: 'On this page' });
    const anchors = within(toc).getAllByRole('link');

    expect(anchors).toHaveLength(4);
    anchors.forEach((anchor) => {
      const href = anchor.getAttribute('href');
      expect(href).toMatch(/^#[a-z-]+$/);
      expect(container.querySelector(href)).not.toBeNull();
    });
  });

  it('orders the section headings for a top-to-bottom read', () => {
    renderPage();

    const headings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);

    expect(headings).toEqual([
      'Local By Design',
      'Zero Database',
      'Web Crypto API',
      'Randomness You Can Trust',
      'Password Strength, Honestly',
      'Encrypted Local Notes',
      'Encryption Tool',
    ]);
  });

  it('defines entropy in the randomness introduction before the panels use it', () => {
    const { container } = renderPage();

    const intro = container.querySelector('#randomness p');
    expect(intro.textContent).toMatch(/bits of entropy/);
    expect(intro.textContent).toMatch(/doubles the number of guesses/);
  });

  it('defines AES-GCM and PBKDF2 before the Encryption Tool reuses them', () => {
    const { container } = renderPage();

    const notesIntro = container.querySelector('#secure-notes p');
    expect(notesIntro.textContent).toMatch(/authenticated/);
    expect(notesIntro.textContent).toMatch(/key-derivation function/);
  });

  it('defines salt and IV before the specs table lists them', () => {
    const { container } = renderPage();

    const section = container.querySelector('#secure-notes');
    const definition = [...section.querySelectorAll('p')].find((paragraph) =>
      /initialization vector/.test(paragraph.textContent)
    );
    const specs = section.querySelector('dl');

    expect(definition).toBeTruthy();
    expect(definition.textContent).toMatch(/salt/);
    expect(
      definition.compareDocumentPosition(specs) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  it('absorbs the FAQ answers into their sections instead of a repeating FAQ', () => {
    renderPage();

    expect(
      screen.queryByRole('heading', { name: 'Common Questions' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('How accurate is the password strength estimate?')
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(/clearing your browser data deletes them permanently/)
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Generated passwords and passphrases are not stored at all/
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(/you are encouraged to review the code yourself/)
    ).toBeInTheDocument();
  });

  it('replaces the sample envelope with a real one on request', async () => {
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Make a real one' }));

    expect(
      await screen.findByText(/encrypted a moment ago/)
    ).toBeInTheDocument();
    const envelope = JSON.parse(screen.getByText(/"cipher"/).textContent);
    expect(Object.keys(envelope)).toEqual(['cipher', 'iv', 'salt']);
  });
});
