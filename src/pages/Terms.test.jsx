import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { Terms } from './Terms';
import { renderWithProviders } from '../test/renderWithProviders';

describe('Terms', () => {
  it('renders the page heading and opens with the summary', () => {
    renderWithProviders(<Terms />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Terms of Service' })
    ).toBeInTheDocument();
    expect(screen.getByText('Use at your own risk.')).toBeInTheDocument();
  });

  it('sets a document title and a self-referencing canonical URL', async () => {
    renderWithProviders(<Terms />);

    await waitFor(() => {
      expect(document.title).toBe('Terms of Service');
    });
    expect(
      document.head.querySelector('link[rel="canonical"]')
    ).toHaveAttribute('href', '/terms');
  });

  it('links the backup duty to the Secure Notes tool that provides it', () => {
    renderWithProviders(<Terms />);

    expect(screen.getByRole('link', { name: 'Secure Notes' })).toHaveAttribute(
      'href',
      '/tools/secure-notes'
    );
  });

  it('points at the license that covers the source code', () => {
    renderWithProviders(<Terms />);

    expect(screen.getByRole('link', { name: 'MIT License' })).toHaveAttribute(
      'href',
      'https://github.com/rezalabs/strongroom/blob/main/LICENSE'
    );
  });
});
