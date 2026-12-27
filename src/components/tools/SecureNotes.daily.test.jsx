import React, { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { SecureNotes } from './SecureNotes';
import { DraftProvider } from '../DraftProvider';
import { CryptoUtils } from '../../lib/crypto';
import { renderWithProviders } from '../../test/renderWithProviders';

const STORAGE_KEY = 'strongroom_notes_v1';

/** Stands in for navigating to another tool and back. */
function Visits() {
  const [here, setHere] = useState(true);
  return (
    <DraftProvider>
      <button type="button" onClick={() => setHere(!here)}>
        Switch tool
      </button>
      {here && <SecureNotes />}
    </DraftProvider>
  );
}

async function seed(notes) {
  const salt = CryptoUtils.bufferToBase64(new Uint8Array(16));
  const payload = await CryptoUtils.encrypt(notes, 'pw-for-notes', salt);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

async function unlock() {
  fireEvent.change(screen.getByPlaceholderText('Master password'), {
    target: { value: 'pw-for-notes' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
  await waitFor(() =>
    expect(screen.queryByText('Notes locked')).not.toBeInTheDocument()
  );
}

const type = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const switchTool = () => fireEvent.click(screen.getByText('Switch tool'));

const NOTE = {
  id: 1,
  title: 'Server',
  content: 'old',
  date: '2024-01-01T00:00:00.000Z',
};

describe('SecureNotes in daily use', () => {
  it('keeps an unsaved note while another tool is used', () => {
    renderWithProviders(<Visits />);
    fireEvent.click(screen.getByRole('button', { name: 'New note' }));
    type('Title', 'Router');
    type('Content', 'half written');

    switchTool();
    switchTool();

    expect(screen.getByLabelText('Title')).toHaveValue('Router');
    expect(screen.getByLabelText('Content')).toHaveValue('half written');
  });

  it('shows a kept draft only after the vault is unlocked again', async () => {
    await seed([NOTE]);
    renderWithProviders(<Visits />);
    await unlock();
    fireEvent.click(screen.getByRole('button', { name: 'New note' }));
    type('Title', 'Router');

    switchTool();
    switchTool();

    expect(screen.queryByDisplayValue('Router')).not.toBeInTheDocument();
    expect(screen.getByText(/waiting inside/)).toBeInTheDocument();
    await unlock();
    expect(screen.getByLabelText('Title')).toHaveValue('Router');
  });

  it('does not lose an edit of a note that was removed meanwhile', async () => {
    await seed([NOTE]);
    renderWithProviders(<Visits />);
    await unlock();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Server' }));
    type('Content', 'rewritten');

    await seed([]);
    fireEvent(window, new StorageEvent('storage', { key: STORAGE_KEY }));
    await unlock();
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));

    await waitFor(() =>
      expect(screen.getByText('rewritten')).toBeInTheDocument()
    );
  });

  it('saves with Ctrl+Enter from the content field', async () => {
    await seed([NOTE]);
    renderWithProviders(<Visits />);
    await unlock();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Server' }));
    type('Content', 'new');
    fireEvent.keyDown(screen.getByLabelText('Content'), {
      key: 'Enter',
      ctrlKey: true,
    });

    const card = await screen.findByRole('article');
    expect(within(card).getByText('new')).toBeInTheDocument();
  });
});
