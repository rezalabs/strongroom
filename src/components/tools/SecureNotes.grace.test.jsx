import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { SecureNotes } from './SecureNotes';
import { CryptoUtils } from '../../lib/crypto';
import { getPreference } from '../../lib/preferences';
import { renderWithProviders } from '../../test/renderWithProviders';

const OPTION = 'Stay unlocked for 1 minute after I leave this tab';

async function openVault() {
  const salt = CryptoUtils.bufferToBase64(new Uint8Array(16));
  const payload = await CryptoUtils.encrypt(
    [
      {
        id: 1,
        title: 'Server',
        content: 'x',
        date: '2024-01-01T00:00:00.000Z',
      },
    ],
    'pw-for-notes',
    salt
  );
  localStorage.setItem('strongroom_notes_v1', JSON.stringify(payload));
  renderWithProviders(<SecureNotes />);
  fireEvent.change(screen.getByPlaceholderText('Master password'), {
    target: { value: 'pw-for-notes' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
  await waitFor(() => expect(screen.getByText('Server')).toBeInTheDocument());
}

function setHidden(hidden) {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: hidden,
  });
  fireEvent(document, new Event('visibilitychange'));
}

const isOpen = () => screen.queryByText('Server') !== null;
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

describe('staying unlocked for a minute', () => {
  afterEach(() => {
    vi.useRealTimers();
    setHidden(false);
  });

  it('is off until chosen, so leaving the tab locks at once', async () => {
    await openVault();
    expect(screen.getByLabelText(OPTION)).not.toBeChecked();
    setHidden(true);
    expect(isOpen()).toBe(false);
  });

  it('stays open when the user is back within a minute', async () => {
    await openVault();
    fireEvent.click(screen.getByLabelText(OPTION));
    expect(getPreference('notes').grace).toBe(true);
    vi.useFakeTimers();

    setHidden(true);
    wait(59_000);
    setHidden(false);
    wait(5_000);

    expect(isOpen()).toBe(true);
  });

  it('locks after a minute away, while still hidden', async () => {
    await openVault();
    fireEvent.click(screen.getByLabelText(OPTION));
    vi.useFakeTimers();

    setHidden(true);
    wait(60_000);

    expect(isOpen()).toBe(false);
    expect(screen.getByText(/away for a minute/)).toBeInTheDocument();
  });

  it('locks on return if the browser held the timer back', async () => {
    await openVault();
    fireEvent.click(screen.getByLabelText(OPTION));
    vi.useFakeTimers();

    setHidden(true);
    // The clock moves on without the timer firing, as in a sleeping laptop.
    vi.setSystemTime(Date.now() + 10 * 60_000);
    act(() => setHidden(false));

    expect(isOpen()).toBe(false);
  });
});
