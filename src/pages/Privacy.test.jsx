import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { Privacy } from './Privacy';
import { renderWithProviders } from '../test/renderWithProviders';

describe('Privacy', () => {
  it('renders the page heading and opens with the answer', () => {
    renderWithProviders(<Privacy />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Privacy Policy' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('We collect ZERO data. Period.')
    ).toBeInTheDocument();
  });

  it('sets a document title and a self-referencing canonical URL', async () => {
    renderWithProviders(<Privacy />);

    await waitFor(() => {
      expect(document.title).toBe('Privacy Policy');
    });
    expect(
      document.head.querySelector('link[rel="canonical"]')
    ).toHaveAttribute('href', '/privacy');
  });

  it('links the architecture claim to the page that explains it', () => {
    renderWithProviders(<Privacy />);

    expect(
      screen.getByRole('link', { name: 'client-side architecture' })
    ).toHaveAttribute('href', '/how-it-works');
  });

  it('links the local storage section to the Secure Notes tool', () => {
    renderWithProviders(<Privacy />);

    expect(screen.getByRole('link', { name: 'Secure Notes' })).toHaveAttribute(
      'href',
      '/tools/secure-notes'
    );
  });

  it('discloses the host request logs and gives the reporting address', () => {
    renderWithProviders(<Privacy />);

    expect(
      screen.getByText(/served by GitHub Pages, a third-party host/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'security@rezalabs.com' })
    ).toHaveAttribute('href', 'mailto:security@rezalabs.com');
  });

  it('discloses the saved settings and the offline copy', () => {
    renderWithProviders(<Privacy />);

    expect(
      screen.getByText(/remembers your display and generator settings/)
    ).toHaveTextContent(
      /Neither holds anything you generated.*can contain punctuation only/
    );
  });
});
