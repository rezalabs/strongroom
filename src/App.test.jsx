import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';
import { ToastProvider } from './components/ui/Toast';
import { ROUTE_PATHS } from './constants/routes';

const ROUTES = [
  ['/', 'Tools'],
  ['/tools/password-generator', 'Password Generator'],
  ['/tools/passphrase-generator', 'Passphrase Generator'],
  ['/tools/password-strength', 'Password Strength'],
  ['/tools/hash-generator', 'Hash Generator'],
  ['/tools/token-generator', 'Token Generator'],
  ['/tools/encryption-tool', 'Encryption Tool'],
  ['/tools/secure-notes', 'Secure Notes'],
  ['/how-it-works', 'How It Works & Security Model'],
  ['/privacy', 'Privacy Policy'],
  ['/terms', 'Terms of Service'],
];

function renderAppAt(route) {
  window.history.pushState({}, '', route);
  return render(
    <ToastProvider>
      <App />
    </ToastProvider>
  );
}

describe('App routing', () => {
  it('routes exactly the paths the build writes a static page for', () => {
    expect(ROUTES.map(([route]) => route).sort()).toEqual(
      [...ROUTE_PATHS].sort()
    );
  });

  it.each(ROUTES)('renders the %s route', (route, heading) => {
    renderAppAt(route);

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it('shows the page-not-found view for an unknown route', () => {
    renderAppAt('/this-route-does-not-exist');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Page Not Found' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Tools' })
    ).not.toBeInTheDocument();
  });

  it('navigates from the dashboard to a tool page', () => {
    renderAppAt('/');

    fireEvent.click(screen.getByRole('link', { name: /Password Generator/ }));

    expect(
      screen.getByRole('heading', { name: 'Password Generator' })
    ).toBeInTheDocument();
  });
});

describe('App routing under a deployment base path', () => {
  const BASE = '/strongroom/';

  /**
   * BASE_PATH is read when the module graph loads, so the app is imported
   * fresh after the build-time base URL is stubbed.
   */
  async function renderAppUnderBaseAt(route) {
    vi.stubEnv('BASE_URL', BASE);
    vi.resetModules();
    const { default: BasedApp } = await import('./App');
    const { ToastProvider: BasedToastProvider } =
      await import('./components/ui/Toast');
    window.history.pushState({}, '', route);
    return render(
      <BasedToastProvider>
        <BasedApp />
      </BasedToastProvider>
    );
  }

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
    window.history.pushState({}, '', '/');
  });

  it('renders the tool page for a path under the base', async () => {
    await renderAppUnderBaseAt('/strongroom/tools/hash-generator');

    expect(
      screen.getByRole('heading', { name: 'Hash Generator' })
    ).toBeInTheDocument();
  });

  it('accepts the base path without its trailing slash', async () => {
    await renderAppUnderBaseAt('/strongroom');

    expect(screen.getByRole('heading', { name: 'Tools' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /Hash Generator/ })
    ).toHaveAttribute('href', '/strongroom/tools/hash-generator');
  });

  it('keeps the base path in dashboard links and the canonical link', async () => {
    await renderAppUnderBaseAt('/strongroom/');

    expect(
      screen.getByRole('link', { name: /Password Generator/ })
    ).toHaveAttribute('href', '/strongroom/tools/password-generator');
    await vi.waitFor(() => {
      expect(
        document.head.querySelector('link[rel="canonical"]')
      ).toHaveAttribute('href', '/strongroom/');
    });
  });
});
