import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { NotFound } from './NotFound';
import { renderWithProviders } from '../test/renderWithProviders';

describe('NotFound', () => {
  it('says the page does not exist', () => {
    renderWithProviders(<NotFound />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Page Not Found' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/There is no page at this address/)
    ).toBeInTheDocument();
  });

  it('sets its own title and declares no canonical URL', async () => {
    renderWithProviders(<NotFound />);

    await waitFor(() => {
      expect(document.title).toBe('Page Not Found');
    });
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('offers links to the main sections', () => {
    renderWithProviders(<NotFound />);

    expect(
      screen.getByRole('link', { name: 'Browse all tools' })
    ).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'How it works' })).toHaveAttribute(
      'href',
      '/how-it-works'
    );
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'href',
      '/privacy'
    );
  });
});
