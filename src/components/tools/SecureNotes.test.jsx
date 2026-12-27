import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import {
  act,
  screen,
  fireEvent,
  waitFor,
  within,
} from '@testing-library/react';
import { SecureNotes } from './SecureNotes';
import { CryptoUtils } from '../../lib/crypto';
import { renderWithProviders } from '../../test/renderWithProviders';

const STORAGE_KEY = 'strongroom_notes_v1';
const NOTES_PASSWORD = 'notes-password';
const STORED_NOTE = {
  id: 1700000000000,
  title: 'Recovery codes',
  content: 'one two three',
  date: '2024-01-01T00:00:00.000Z',
};

async function encryptNotes(password, notes) {
  const salt = CryptoUtils.bufferToBase64(
    window.crypto.getRandomValues(new Uint8Array(16))
  );
  return CryptoUtils.encrypt(notes, password, salt);
}

async function seedNotes(password, notes) {
  const encrypted = await encryptNotes(password, notes);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
}

function readStoredNotes() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

function readStoredNotesRaw() {
  return localStorage.getItem(STORAGE_KEY);
}

function fillNote(title, content) {
  fireEvent.change(screen.getByPlaceholderText('What is this about?'), {
    target: { value: title },
  });
  fireEvent.change(screen.getByLabelText('Content'), {
    target: { value: content },
  });
}

function saveNote() {
  fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
}

/** Fills in the dialog that asks for a new master password. */
function chooseMasterPassword(password, repeated = password) {
  const dialog = within(screen.getByRole('dialog'));
  fireEvent.change(dialog.getByLabelText('Master password'), {
    target: { value: password },
  });
  fireEvent.change(dialog.getByLabelText('The same again'), {
    target: { value: repeated },
  });
  fireEvent.click(
    dialog.getByRole('button', { name: /Encrypt and save|Change password/ })
  );
}

function answerDialog(name) {
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name })
  );
}

async function unlockNotes(password) {
  fireEvent.change(screen.getByPlaceholderText('Master password'), {
    target: { value: password },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Unlock' }));
}

/**
 * Clicks the delete control of the note card with the given title.
 */
function clickDeleteForNote(title) {
  fireEvent.click(screen.getByRole('button', { name: `Delete ${title}` }));
}

function stubObjectUrl() {
  const blobs = [];
  const createObjectURL = vi.fn((blob) => {
    blobs.push(blob);
    return 'blob:strongroom-notes';
  });
  const revokeObjectURL = vi.fn();

  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: revokeObjectURL,
  });

  return { blobs, createObjectURL, revokeObjectURL };
}

async function importFile(file) {
  fireEvent.change(screen.getByLabelText('Import backup'), {
    target: { files: [file] },
  });
}

describe('SecureNotes', () => {
  it('shows an empty notes list when nothing is stored', () => {
    renderWithProviders(<SecureNotes />);

    expect(screen.getByText('No notes yet')).toBeInTheDocument();
  });

  it('requires a title and content before saving', () => {
    renderWithProviders(<SecureNotes />);

    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    saveNote();

    expect(
      screen.getByText('A note needs a title and some content')
    ).toBeInTheDocument();
  });

  it('saves a note encrypted with the chosen master password', async () => {
    renderWithProviders(<SecureNotes />);

    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    fillNote('Wifi password', 'correct horse battery staple');
    saveNote();
    chooseMasterPassword(NOTES_PASSWORD);

    expect(await screen.findByText('Wifi password')).toBeInTheDocument();
    expect(
      screen.getByText('correct horse battery staple')
    ).toBeInTheDocument();

    const decrypted = await CryptoUtils.decrypt(
      readStoredNotes(),
      NOTES_PASSWORD
    );
    expect(decrypted).toHaveLength(1);
    expect(decrypted[0]).toMatchObject({
      title: 'Wifi password',
      content: 'correct horse battery staple',
    });
  });

  it('does not save when choosing a password is cancelled', () => {
    renderWithProviders(<SecureNotes />);

    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    fillNote('Wifi password', 'correct horse battery staple');
    saveNote();
    answerDialog('Cancel');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Wifi password');
    expect(readStoredNotes()).toBeNull();
  });

  it('reports an incorrect password when unlocking stored notes', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);

    expect(screen.getByText('Notes locked')).toBeInTheDocument();

    await unlockNotes('wrong-password');

    const messages = await screen.findAllByText('Wrong password');
    expect(messages).toHaveLength(2);
  });

  it('lists the stored notes after unlocking', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);

    await unlockNotes(NOTES_PASSWORD);

    expect(await screen.findByText('Recovery codes')).toBeInTheDocument();
    expect(screen.getByText('one two three')).toBeInTheDocument();
  });

  it('keeps the note when deletion is not confirmed', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);
    await screen.findByText('Recovery codes');

    clickDeleteForNote('Recovery codes');
    answerDialog('Cancel');

    expect(screen.getByText('Recovery codes')).toBeInTheDocument();
  });

  it('deletes the note and rewrites storage when confirmed', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);
    await screen.findByText('Recovery codes');

    clickDeleteForNote('Recovery codes');
    answerDialog('Delete note');

    expect(await screen.findByText('Note deleted')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('Recovery codes')).not.toBeInTheDocument();
    });
    const decrypted = await CryptoUtils.decrypt(
      readStoredNotes(),
      NOTES_PASSWORD
    );
    expect(decrypted).toEqual([]);
  });

  it('exports the encrypted storage blob without decrypting it', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    const { blobs, createObjectURL, revokeObjectURL } = stubObjectUrl();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);
    await screen.findByText('Recovery codes');

    fireEvent.click(screen.getByRole('button', { name: /Export backup/ }));

    expect(
      await screen.findByText('Encrypted backup downloaded')
    ).toBeInTheDocument();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    await vi.waitFor(
      () =>
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:strongroom-notes'),
      { timeout: 3000 }
    );
    expect(click).toHaveBeenCalledTimes(1);
    expect(blobs[0]).toHaveProperty('type', 'application/json');
    const exportedText = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blobs[0]);
    });
    expect(exportedText).toBe(readStoredNotesRaw());
  });

  it('reports an export error when nothing is stored', () => {
    const { createObjectURL } = stubObjectUrl();
    renderWithProviders(<SecureNotes />);

    fireEvent.click(screen.getByRole('button', { name: /Export backup/ }));

    expect(
      screen.getByText('Nothing to export yet. Save a note first.')
    ).toBeInTheDocument();
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('imports a valid backup and unlocks it with its own password', async () => {
    const backup = await encryptNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);

    await importFile(
      new File([JSON.stringify(backup)], 'backup.json', {
        type: 'application/json',
      })
    );

    expect(
      await screen.findByText(
        'Backup imported. Unlock with its master password.'
      )
    ).toBeInTheDocument();
    expect(readStoredNotes()).toEqual(backup);

    await unlockNotes(NOTES_PASSWORD);
    expect(await screen.findByText('Recovery codes')).toBeInTheDocument();
  });

  it('rejects a backup that is not an encrypted payload', async () => {
    renderWithProviders(<SecureNotes />);

    await importFile(new File(['not json'], 'backup.json'));

    expect(
      await screen.findByText(
        "That isn't a Strongroom backup. Nothing was changed."
      )
    ).toBeInTheDocument();
    expect(readStoredNotes()).toBeNull();
  });

  it('rejects a backup file larger than the size limit', async () => {
    renderWithProviders(<SecureNotes />);

    await importFile(
      new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'backup.json')
    );

    expect(
      await screen.findByText('That file is too large to be a backup')
    ).toBeInTheDocument();
    expect(readStoredNotes()).toBeNull();
  });

  it('keeps the existing notes when replacing them is cancelled', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    const original = readStoredNotesRaw();
    const backup = await encryptNotes('other-password', [
      { ...STORED_NOTE, title: 'Other note' },
    ]);
    renderWithProviders(<SecureNotes />);

    await importFile(
      new File([JSON.stringify(backup)], 'backup.json', {
        type: 'application/json',
      })
    );
    await screen.findByRole('dialog');
    answerDialog('Cancel');

    expect(readStoredNotesRaw()).toBe(original);
  });

  it('replaces the existing notes when replacing them is confirmed', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    const backup = await encryptNotes('other-password', [
      { ...STORED_NOTE, id: 2, title: 'Other note' },
    ]);
    renderWithProviders(<SecureNotes />);

    await importFile(
      new File([JSON.stringify(backup)], 'backup.json', {
        type: 'application/json',
      })
    );
    await screen.findByRole('dialog');
    answerDialog('Replace notes');

    expect(
      await screen.findByText(
        'Backup imported. Unlock with its master password.'
      )
    ).toBeInTheDocument();
    expect(readStoredNotes()).toEqual(backup);

    await unlockNotes('other-password');
    expect(await screen.findByText('Other note')).toBeInTheDocument();
  });

  it('asks for the master password once, not on every save', async () => {
    renderWithProviders(<SecureNotes />);
    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    fillNote('First', 'one');
    saveNote();
    chooseMasterPassword(NOTES_PASSWORD);
    await screen.findByText('First');

    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    fillNote('Second', 'two');
    saveNote();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Second')).toBeInTheDocument();
    const stored = await CryptoUtils.decrypt(readStoredNotes(), NOTES_PASSWORD);
    expect(stored.map((note) => note.title)).toEqual(['First', 'Second']);
  });

  it('stores nothing when the two new passwords differ', () => {
    renderWithProviders(<SecureNotes />);
    fireEvent.click(screen.getByRole('button', { name: /New note/ }));
    fillNote('First', 'one');
    saveNote();

    chooseMasterPassword(NOTES_PASSWORD, 'notes-pasword');

    expect(
      screen.getByText('The two passwords are different. Type them again.')
    ).toBeInTheDocument();
    expect(readStoredNotes()).toBeNull();
  });

  it('edits a note in place and keeps its id and the stored format', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Edit Recovery codes' })
    );
    expect(screen.getByLabelText('Content')).toHaveValue('one two three');
    fillNote('Recovery codes', 'four five six');
    saveNote();

    expect(await screen.findByText('Note saved')).toBeInTheDocument();
    expect(screen.getByText('four five six')).toBeInTheDocument();
    const stored = await CryptoUtils.decrypt(readStoredNotes(), NOTES_PASSWORD);
    expect(stored).toEqual([
      {
        id: STORED_NOTE.id,
        title: 'Recovery codes',
        content: 'four five six',
        date: expect.any(String),
      },
    ]);
  });

  it('asks before discarding changes and leaves the note alone', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);
    fireEvent.click(
      await screen.findByRole('button', { name: 'Edit Recovery codes' })
    );
    fillNote('Recovery codes', 'changed');

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    answerDialog('Discard');

    expect(screen.getByText('one two three')).toBeInTheDocument();
  });

  it('finds notes by title or content', async () => {
    await seedNotes(NOTES_PASSWORD, [
      STORED_NOTE,
      { ...STORED_NOTE, id: 2, title: 'Door', content: 'code 7714' },
    ]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);
    const search = await screen.findByRole('searchbox');

    fireEvent.change(search, { target: { value: 'CODE 77' } });
    expect(screen.getByText('Door')).toBeInTheDocument();
    expect(screen.queryByText('Recovery codes')).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'zebra' } });
    expect(screen.getByText('No note mentions "zebra".')).toBeInTheDocument();
  });

  it('copies the content of a note', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);

    fireEvent.click(
      await screen.findByRole('button', { name: 'Copy Recovery codes' })
    );

    expect(writeText).toHaveBeenCalledWith('one two three');
    expect(await screen.findByText('Note copied')).toBeInTheDocument();
  });

  it('changes the master password only when the current one is right', async () => {
    await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
    renderWithProviders(<SecureNotes />);
    await unlockNotes(NOTES_PASSWORD);
    fireEvent.click(
      await screen.findByRole('button', { name: /Change password/ })
    );
    const current = screen.getByLabelText('Current password');

    fireEvent.change(current, { target: { value: 'a guess' } });
    chooseMasterPassword('new-master-password');
    expect(
      screen.getByText('The current password is not right.')
    ).toBeInTheDocument();

    fireEvent.change(current, { target: { value: NOTES_PASSWORD } });
    chooseMasterPassword('new-master-password');
    expect(
      await screen.findByText('Master password changed')
    ).toBeInTheDocument();

    const stored = readStoredNotes();
    await expect(
      CryptoUtils.decrypt(stored, 'new-master-password')
    ).resolves.toEqual([STORED_NOTE]);
    await expect(CryptoUtils.decrypt(stored, NOTES_PASSWORD)).rejects.toThrow();
  });

  describe('locking', () => {
    function hideTab() {
      vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      fireEvent(document, new Event('visibilitychange'));
    }

    async function openVault() {
      await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
      renderWithProviders(<SecureNotes />);
      await unlockNotes(NOTES_PASSWORD);
      await screen.findByText('Recovery codes');
    }

    it('locks when the tab is hidden and says why', async () => {
      await openVault();

      hideTab();

      expect(screen.queryByText('Recovery codes')).not.toBeInTheDocument();
      expect(
        screen.getByText('Locked when you left this tab.')
      ).toBeInTheDocument();
    });

    it('stays shut when the tab is hidden while the key is derived', async () => {
      await seedNotes(NOTES_PASSWORD, [STORED_NOTE]);
      renderWithProviders(<SecureNotes />);
      unlockNotes(NOTES_PASSWORD);

      hideTab();

      expect(
        await screen.findByText('Locked when you left this tab.')
      ).toBeInTheDocument();
      expect(screen.queryByText('Recovery codes')).not.toBeInTheDocument();
    });

    it('does not lock a visitor who has no vault yet', () => {
      renderWithProviders(<SecureNotes />);

      hideTab();

      expect(screen.getByText('No notes yet')).toBeInTheDocument();
    });

    it('keeps an unsaved draft through a lock', async () => {
      await openVault();
      fireEvent.click(screen.getByRole('button', { name: /New note/ }));
      fillNote('Half done', 'more to come');

      hideTab();
      expect(
        screen.getByText(/The note you were writing is waiting inside/)
      ).toBeInTheDocument();
      vi.mocked(
        Object.getOwnPropertyDescriptor(document, 'hidden').get
      ).mockReturnValue(false);

      await unlockNotes(NOTES_PASSWORD);
      expect(await screen.findByLabelText('Title')).toHaveValue('Half done');
    });

    it('locks after five minutes without activity', async () => {
      await openVault();
      vi.useFakeTimers();
      // Activity starts the clock again, here under the fake timers.
      fireEvent.keyDown(window);

      act(() => vi.advanceTimersByTime(5 * 60 * 1000 - 1));
      expect(screen.getByText('Recovery codes')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));

      expect(
        screen.getByText('Locked after five minutes without activity.')
      ).toBeInTheDocument();
    });

    it('locks when another tab stored a different version', async () => {
      await openVault();

      fireEvent(
        window,
        new StorageEvent('storage', { key: STORAGE_KEY, newValue: 'other' })
      );

      expect(
        screen.getByText(/Your notes changed in another tab/)
      ).toBeInTheDocument();
    });
  });
});
