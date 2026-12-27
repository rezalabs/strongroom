import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { Layout } from './Layout';
import { renderWithProviders } from '../test/renderWithProviders';

describe('Layout', () => {
  it('renders children inside the main region', () => {
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>
    );

    expect(screen.getByText('page content')).toBeInTheDocument();
  });

  it('links the footer to the source repository', () => {
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>
    );

    expect(
      screen.getByRole('link', { name: 'rezalabs/Strongroom' })
    ).toHaveAttribute('href', 'https://github.com/rezalabs/strongroom');
  });

  it('offers a skip link that targets the main region', () => {
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>
    );

    expect(
      screen.getByRole('link', { name: 'Skip to content' })
    ).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });

  it('marks the header link of the current page', () => {
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>,
      { route: '/privacy' }
    );

    const header = within(screen.getByRole('navigation', { name: 'Site' }));

    expect(header.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(
      header.getByRole('link', { name: 'How it works' })
    ).not.toHaveAttribute('aria-current');
  });

  it('links the footer to the static pages', () => {
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>
    );

    const footer = within(screen.getByRole('contentinfo'));

    expect(footer.getByRole('link', { name: 'How it works' })).toHaveAttribute(
      'href',
      '/how-it-works'
    );
    expect(footer.getByRole('link', { name: 'Privacy' })).toHaveAttribute(
      'href',
      '/privacy'
    );
    expect(footer.getByRole('link', { name: 'Terms' })).toHaveAttribute(
      'href',
      '/terms'
    );
  });

  it('links the copyright credit to the maker', () => {
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>
    );

    const footer = within(screen.getByRole('contentinfo'));
    expect(footer.getByText(/© 2025-2026/)).toBeInTheDocument();
    expect(footer.getByRole('link', { name: 'RezaLabs' })).toHaveAttribute(
      'href',
      'https://rezalabs.com'
    );
  });

  it('says that the tools still work when the connection drops', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderWithProviders(
      <Layout>
        <p>page content</p>
      </Layout>
    );
    expect(screen.getByText(/You're offline/)).toBeInTheDocument();

    onLine.mockReturnValue(true);
    fireEvent(window, new Event('online'));

    expect(screen.queryByText(/You're offline/)).not.toBeInTheDocument();
    expect(screen.getByText(/Back online/)).toBeInTheDocument();
  });

  it('moves focus to the new page and announces it', () => {
    renderWithProviders(
      <Layout>
        <h1>New page</h1>
      </Layout>
    );
    expect(screen.getAllByText('New page')).toHaveLength(1);

    fireEvent.click(screen.getAllByRole('link', { name: 'Privacy' })[0]);

    expect(screen.getByRole('main')).toHaveFocus();
    expect(screen.getAllByText('New page')).toHaveLength(2);
  });

  describe('display settings', () => {
    function openSettings() {
      renderWithProviders(
        <Layout>
          <p>page content</p>
        </Layout>
      );
      fireEvent.click(screen.getByRole('button', { name: 'Display settings' }));
      return within(screen.getByRole('dialog'));
    }
    const root = document.documentElement;

    it('switches the theme and the motion at once and remembers both', () => {
      const dialog = openSettings();

      fireEvent.click(dialog.getByRole('radio', { name: 'Night' }));
      fireEvent.click(dialog.getByRole('radio', { name: 'Calm' }));

      expect(root).toHaveAttribute('data-theme', 'night');
      expect(root).toHaveAttribute('data-motion', 'calm');
      expect(
        JSON.parse(localStorage.getItem('strongroom_prefs_v1')).display
      ).toEqual({ theme: 'night', motion: 'calm' });
    });

    it('returns to the defaults on request', () => {
      const dialog = openSettings();
      fireEvent.click(dialog.getByRole('radio', { name: 'Night' }));

      fireEvent.click(dialog.getByRole('button', { name: 'Reset settings' }));

      expect(root).toHaveAttribute('data-theme', 'day');
      expect(localStorage.getItem('strongroom_prefs_v1')).toBeNull();
    });
  });
});
