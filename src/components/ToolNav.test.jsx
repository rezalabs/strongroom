import React from 'react';
import { describe, it, expect } from 'vitest';
import { screen, within } from '@testing-library/react';
import { ToolNav } from './ToolNav';
import { TOOLS } from '../constants/dashboard';
import { renderWithProviders } from '../test/renderWithProviders';

function renderToolNavAt(route) {
  renderWithProviders(<ToolNav />, { route });
  return within(screen.getByRole('navigation', { name: 'Tools' }));
}

describe('ToolNav', () => {
  it('links back to the dashboard and to every tool in order', () => {
    const nav = renderToolNavAt('/tools/hash-generator');

    expect(
      nav.getAllByRole('link').map((link) => link.getAttribute('href'))
    ).toEqual(['/', ...TOOLS.map((tool) => `/tools/${tool.id}`)]);
    expect(nav.getByRole('link', { name: 'All tools' })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('marks only the current tool as the current page', () => {
    const nav = renderToolNavAt('/tools/hash-generator');

    const current = nav
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent('Hash Generator');
  });
});
