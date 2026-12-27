import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { Dashboard } from './Dashboard';
import { TOOLS } from '../constants/dashboard';
import { renderWithProviders } from '../test/renderWithProviders';

const DOCUMENTED_TOOL_ROUTES = [
  '/tools/password-generator',
  '/tools/passphrase-generator',
  '/tools/password-strength',
  '/tools/hash-generator',
  '/tools/token-generator',
  '/tools/encryption-tool',
  '/tools/secure-notes',
];

function renderDashboard() {
  return renderWithProviders(<Dashboard />);
}

describe('Dashboard', () => {
  it('renders the Tools heading and its subtitle', () => {
    renderDashboard();

    expect(
      screen.getByRole('heading', { name: 'Tools', level: 1 })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Pick a tool and get on with it.')
    ).toBeInTheDocument();
  });

  it('links every tool to its route with the tool title and description', () => {
    renderDashboard();

    const linksByHref = new Map(
      screen
        .getAllByRole('link')
        .map((link) => [link.getAttribute('href'), link])
    );

    TOOLS.forEach((tool) => {
      const link = linksByHref.get(`/tools/${tool.id}`);
      expect(link.getAttribute('href')).toBe(`/tools/${tool.id}`);
      expect(link).toHaveTextContent(tool.title);
      expect(link).toHaveTextContent(tool.desc);
    });
  });

  it('lists exactly the documented tools in the documented order', () => {
    renderDashboard();

    const renderedRoutes = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'));

    expect(renderedRoutes).toEqual(DOCUMENTED_TOOL_ROUTES);
  });

  it('sets a document title that matches the main heading', async () => {
    renderDashboard();

    await waitFor(() => {
      expect(document.title).toBe('Tools');
    });
  });

  it('renders without emitting React warnings', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    renderDashboard();

    expect(consoleError).not.toHaveBeenCalled();
  });

  describe('quick password', () => {
    const quick = () =>
      within(
        screen.getByRole('region', { name: 'Need a password? Take this one.' })
      );
    const value = () =>
      quick().getByRole('heading').nextElementSibling.textContent.trim();

    it('offers a password that can be copied without opening a tool', async () => {
      const writeText = vi.spyOn(navigator.clipboard, 'writeText');
      renderDashboard();
      const password = value();
      expect(password).toHaveLength(16);

      fireEvent.click(quick().getByRole('button', { name: 'Copy password' }));

      expect(writeText).toHaveBeenCalledWith(password);
      expect(await screen.findByText('Password copied')).toBeInTheDocument();
    });

    it('draws another password and follows the dial', () => {
      renderDashboard();
      const first = value();

      fireEvent.click(quick().getByRole('button', { name: 'Draw another' }));
      expect(value()).not.toBe(first);

      fireEvent.change(quick().getByRole('slider'), {
        target: { value: '40' },
      });
      expect(value()).toHaveLength(40);
    });

    it('explains itself when every character set is switched off', () => {
      localStorage.setItem(
        'strongroom_prefs_v1',
        JSON.stringify({
          password: {
            upper: false,
            lower: false,
            numbers: false,
            symbols: false,
          },
        })
      );
      renderDashboard();

      expect(
        screen.getByText('No characters to draw from')
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Copy password' })
      ).not.toBeInTheDocument();
    });
  });
});
