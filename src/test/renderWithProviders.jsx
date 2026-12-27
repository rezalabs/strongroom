import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ToastProvider } from '../components/ui/Toast';

/**
 * Renders a component inside the providers every tool depends on: routing,
 * document head management, and the toast context that `useToast` requires.
 * @param {React.ReactElement} ui - Element under test
 * @param {{ route?: string }} [options] - Initial router entry
 * @returns {import('@testing-library/react').RenderResult}
 */
export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>{ui}</ToastProvider>
      </MemoryRouter>
    </HelmetProvider>
  );
}
