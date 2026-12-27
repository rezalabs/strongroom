import React, { useState, useEffect, useId, useRef } from 'react';
import {
  Download,
  FileText,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Save,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { ConfirmDialog, NewPasswordDialog } from './SecureNotesDialogs';
import { Latch } from '../ui/Choices';
import { CopyButton } from '../ui/CopyButton';
import { PasswordField } from '../ui/PasswordField';
import { EMPTY_DRAFT, useHeldDraft } from '../../hooks/useHeldDraft';
import { useUnsavedWarning } from '../../hooks/useUnsavedWarning';
import { usePreference } from '../../hooks/usePreference';
import { useNotesVault } from '../../hooks/useNotesVault';
import { useToast } from '../../hooks/useToast';
import { downloadText, readFileAsText } from '../../lib/files';
import { isEncryptedPayload } from '../../lib/notes';

const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

const LOCK_REASONS = {
  away: 'Locked when you left this tab.',
  gone: 'Locked because you were away for a minute.',
  idle: 'Locked after five minutes without activity.',
  changed: 'Your notes changed in another tab. Unlock to load that version.',
};

/** @param {unknown} error */
function saveErrorMessage(error) {
  return error instanceof DOMException && error.name === 'QuotaExceededError'
    ? 'This browser has no room left. Export a backup, then delete a few notes.'
    : "Couldn't save. The stored notes were not changed.";
}

function ImportBackupButton({ onImport }) {
  return (
    <label className="btn-secondary">
      <Upload className="size-5" aria-hidden="true" />
      Import backup
      <input
        type="file"
        accept="application/json,.json"
        onChange={onImport}
        className="sr-only"
      />
    </label>
  );
}

function UnlockForm({ reason, hasDraft, onUnlock }) {
  const passwordId = useId();
  const errorId = useId();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [failures, setFailures] = useState(0);
  const [error, setError] = useState('');
  const showToast = useToast();

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onUnlock(password);
      showToast('Notes unlocked');
    } catch {
      setBusy(false);
      setError('Wrong password');
      setFailures(failures + 1);
      showToast('Wrong password', 'error');
    }
  };

  return (
    <form onSubmit={submit}>
      <h2 className="heading text-title">Notes locked</h2>
      <p className="mt-2">
        {LOCK_REASONS[reason] ?? 'Your master password opens them.'}
        {hasDraft && ' The note you were writing is waiting inside.'}
      </p>
      {/* A new key restarts the rattle for every wrong password. */}
      <div
        key={failures}
        className={`mt-5 flex max-w-lg flex-col gap-2 sm:flex-row ${failures > 0 ? 'animate-rattle' : ''}`}
      >
        <label htmlFor={passwordId} className="sr-only">
          Master password
        </label>
        <PasswordField
          id={passwordId}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError('');
          }}
          className="flex-1"
          placeholder="Master password"
          autoComplete="current-password"
          autoFocus={failures > 0}
          aria-invalid={error !== ''}
          aria-describedby={errorId}
        />
        <button
          type="submit"
          aria-disabled={busy}
          aria-busy={busy}
          className="btn-plate"
        >
          {busy ? (
            <span className="wheel" aria-hidden="true" />
          ) : (
            <Unlock className="size-5" aria-hidden="true" />
          )}
          {busy ? 'Unlocking' : 'Unlock'}
        </button>
      </div>
      <p id={errorId} className="mt-3 min-h-6 font-semibold">
        {error}
      </p>
    </form>
  );
}

function NoteForm({ draft, onChange, onSave, onCancel, busy, invalid }) {
  const titleId = useId();
  const contentId = useId();
  const isEdit = draft.id !== null;

  useEffect(() => {
    document.getElementById(titleId).focus();
  }, [titleId]);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSave();
      }}
      onKeyDown={(event) => {
        const save = event.key === 'Enter' || event.key.toLowerCase() === 's';
        if (!save || !(event.ctrlKey || event.metaKey)) return;
        event.preventDefault();
        if (!busy) onSave();
      }}
    >
      <h2 className="heading text-title">
        {isEdit ? 'Edit note' : 'New note'}
      </h2>
      <p className="hint">Ctrl+Enter or ⌘+Enter saves.</p>
      <div>
        <label htmlFor={titleId} className="label mb-2">
          Title
        </label>
        <input
          id={titleId}
          type="text"
          value={draft.title}
          onChange={(e) => onChange({ ...draft, title: e.target.value })}
          className="field"
          placeholder="What is this about?"
          aria-invalid={invalid && !draft.title}
        />
      </div>
      <div>
        <label htmlFor={contentId} className="label mb-2">
          Content
        </label>
        <textarea
          id={contentId}
          value={draft.content}
          onChange={(e) => onChange({ ...draft, content: e.target.value })}
          className="field block h-56 resize-y font-mono"
          placeholder="Encrypted when you save, readable only with your password"
          aria-invalid={invalid && !draft.content}
        />
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn-plate-quiet">
          Cancel
        </button>
        <button
          type="submit"
          aria-disabled={busy}
          aria-busy={busy}
          className="btn-plate"
        >
          {busy ? (
            <span className="wheel" aria-hidden="true" />
          ) : (
            <Save className="size-5" aria-hidden="true" />
          )}
          {busy ? 'Encrypting' : 'Save note'}
        </button>
      </div>
    </form>
  );
}

function NoteCard({ note, onEdit, onDelete }) {
  return (
    <article className="panel animate-arrive p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0 flex-1 basis-40">
          <h2 className="text-lg leading-snug font-semibold break-words">
            {note.title}
          </h2>
          <p className="hint">
            Saved {new Date(note.date).toLocaleDateString()}
          </p>
        </div>
        <div className="-mr-2 flex">
          <CopyButton
            text={note.content}
            done="Note copied"
            label={`Copy ${note.title}`}
            className="btn-icon"
          />
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${note.title}`}
            className="btn-icon"
          >
            <Pencil className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${note.title}`}
            className="btn-icon btn-icon-danger"
          >
            <Trash2 className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="result px-3.5 py-3 leading-relaxed whitespace-pre-wrap">
        {note.content}
      </p>
    </article>
  );
}

function NoteList({ notes, onEdit, onDelete }) {
  const searchId = useId();
  const [query, setQuery] = useState('');

  if (notes.length === 0) {
    return (
      <div className="panel px-6 py-12 text-center">
        <FileText
          className="mx-auto mb-3 size-9 text-ink-text"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        <p className="heading text-title">No notes yet</p>
        <p className="mt-2 text-ink-muted">
          Write one, and it is encrypted before it is stored.
        </p>
      </div>
    );
  }

  const needle = query.trim().toLowerCase();
  const found = notes
    .filter((note) =>
      `${note.title}\n${note.content}`.toLowerCase().includes(needle)
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      {notes.length > 1 && (
        <div className="panel p-2">
          <label htmlFor={searchId} className="sr-only">
            Search notes
          </label>
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="field"
            placeholder={`Search ${notes.length} notes`}
          />
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {needle && `${found.length} of ${notes.length} notes match`}
      </p>
      {found.length === 0 && (
        <p className="panel px-6 py-10 text-center text-ink-muted">
          No note mentions "{query.trim()}".
        </p>
      )}
      {found.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          onEdit={() => onEdit(note)}
          onDelete={() => onDelete(note)}
        />
      ))}
    </>
  );
}

export function SecureNotes() {
  const showToast = useToast();
  const vault = useNotesVault();
  const { notes, isNew } = vault;
  const newNoteRef = useRef(null);
  const [{ grace }, updateNotesSettings] = usePreference('notes');

  const [{ draft, isEditing }, setEditor] = useHeldDraft();
  const setDraft = (next) => setEditor({ draft: next, isEditing: true });
  const [invalid, setInvalid] = useState(false);
  const [busy, setBusy] = useState(false);
  /** Open dialog: its kind, plus what it is about. */
  const [dialog, setDialog] = useState(null);

  const isLocked = notes === null;
  const hasDraft = isEditing && Boolean(draft.title || draft.content);
  useUnsavedWarning(hasDraft);

  // A dialog must not stay open over a vault that locked behind it.
  useEffect(() => {
    if (isLocked) setDialog(null);
  }, [isLocked]);

  /** Runs a change to the vault and reports it; resolves to whether it worked. */
  const store = async (updatedNotes, message, newPassword) => {
    setBusy(true);
    try {
      await vault.save(updatedNotes, newPassword);
      showToast(message);
      return true;
    } catch (error) {
      showToast(saveErrorMessage(error), 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const closeEditor = () => {
    setEditor({ draft: EMPTY_DRAFT, isEditing: false });
    setInvalid(false);
  };

  const storeDraft = async (newPassword) => {
    const note = {
      id: draft.id ?? Date.now(),
      title: draft.title,
      content: draft.content,
      date: new Date().toISOString(),
    };
    // An edited note can have gone meanwhile, deleted in another tab or
    // replaced by a backup. Saving then adds it back instead of losing it.
    const updatedNotes = notes.some((other) => other.id === note.id)
      ? notes.map((other) => (other.id === note.id ? note : other))
      : [...notes, note];
    if (await store(updatedNotes, 'Note saved', newPassword)) {
      setDialog(null);
      closeEditor();
    }
  };

  const saveDraft = () => {
    if (!draft.title || !draft.content) {
      setInvalid(true);
      showToast('A note needs a title and some content', 'error');
      return;
    }
    if (isNew) setDialog({ kind: 'create' });
    else storeDraft();
  };

  const cancelEditing = () => {
    const original = notes.find((note) => note.id === draft.id) ?? EMPTY_DRAFT;
    const isChanged =
      draft.title !== original.title || draft.content !== original.content;
    if (isChanged) setDialog({ kind: 'discard' });
    else closeEditor();
  };

  const exportBackup = () => {
    const raw = vault.readBackup();
    if (!raw) {
      showToast('Nothing to export yet. Save a note first.', 'error');
      return;
    }

    downloadText('strongroom-notes-backup.json', raw, 'application/json');
    showToast('Encrypted backup downloaded');
  };

  const restore = (payload) => {
    try {
      vault.restoreBackup(payload);
    } catch (error) {
      showToast(saveErrorMessage(error), 'error');
      return;
    }
    setDialog(null);
    showToast('Backup imported. Unlock with its master password.');
  };

  const importBackup = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_BACKUP_BYTES) {
      showToast('That file is too large to be a backup', 'error');
      return;
    }

    try {
      const payload = JSON.parse(await readFileAsText(file));
      if (!isEncryptedPayload(payload)) throw new Error('Not a backup');
      if (vault.readBackup()) setDialog({ kind: 'replace', payload });
      else restore(payload);
    } catch {
      showToast(
        "That isn't a Strongroom backup. Nothing was changed.",
        'error'
      );
    }
  };

  let stage;
  if (isLocked) {
    stage = (
      <UnlockForm
        reason={vault.lockReason}
        hasDraft={hasDraft}
        onUnlock={vault.unlock}
      />
    );
  } else if (isEditing) {
    stage = (
      <NoteForm
        draft={draft}
        onChange={setDraft}
        onSave={saveDraft}
        onCancel={cancelEditing}
        busy={busy}
        invalid={invalid}
      />
    );
  } else {
    stage = (
      <div className="flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-sm">
          {isNew
            ? 'You choose a master password when you save the first note.'
            : grace
              ? 'Open. Locks a minute after you leave this tab, or after five minutes without activity.'
              : 'Open. Locks when you leave this tab, or after five minutes without activity.'}
        </p>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {!isNew && (
            <button
              type="button"
              onClick={() => vault.lock('asked')}
              className="btn-plate-quiet flex-1 whitespace-nowrap"
            >
              <Lock className="size-5" aria-hidden="true" /> Lock
            </button>
          )}
          <button
            ref={newNoteRef}
            type="button"
            onClick={() => setDraft(EMPTY_DRAFT)}
            className="btn-plate flex-1 whitespace-nowrap"
          >
            <Plus className="size-5" aria-hidden="true" /> New note
          </button>
        </div>
      </div>
    );
  }

  return (
    <ToolLayout
      title="Secure Notes"
      description="Securely store private notes encrypted locally in your browser."
      canonical="/tools/secure-notes"
      locked={isLocked}
      stage={stage}
    >
      <div className="space-y-2">
        {!isLocked && !isEditing && (
          <NoteList
            notes={notes}
            onEdit={(note) =>
              setDraft({
                id: note.id,
                title: note.title,
                content: note.content,
              })
            }
            onDelete={(note) => setDialog({ kind: 'delete', note })}
          />
        )}

        {!(isEditing && !isLocked) && (
          <section className="panel p-5">
            <h2 className="label">
              {isLocked ? 'Restoring from a backup?' : 'Backup and password'}
            </h2>
            <p className="hint mt-1 max-w-prose">
              {isLocked
                ? 'Import the file you exported. It opens with the password it was saved with.'
                : 'A backup is the encrypted file itself. Without its password nobody can read it, and nobody can recover that password.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {!isLocked && (
                <button
                  type="button"
                  onClick={exportBackup}
                  className="btn-secondary"
                >
                  <Download className="size-5" aria-hidden="true" /> Export
                  backup
                </button>
              )}
              <ImportBackupButton onImport={importBackup} />
              {!isLocked && !isNew && (
                <button
                  type="button"
                  onClick={() => setDialog({ kind: 'change' })}
                  className="btn-secondary"
                >
                  <KeyRound className="size-5" aria-hidden="true" /> Change
                  password
                </button>
              )}
            </div>
            {!isLocked && !isNew && (
              <div className="mt-5">
                <Latch
                  checked={grace}
                  onChange={(checked) =>
                    updateNotesSettings({ grace: checked })
                  }
                >
                  Stay unlocked for 1 minute after I leave this tab
                </Latch>
                <p className="hint mt-2 max-w-prose">
                  Lets you paste a note elsewhere and come back. For that
                  minute, anyone at this device can return to your open notes.
                </p>
              </div>
            )}
          </section>
        )}
      </div>

      {dialog?.kind === 'create' && (
        <NewPasswordDialog
          title="Choose a master password"
          action="Encrypt and save"
          busy={busy}
          onSubmit={storeDraft}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'change' && (
        <NewPasswordDialog
          title="Change the master password"
          action="Change password"
          checkCurrent={vault.checkPassword}
          busy={busy}
          onSubmit={async (password) => {
            if (await store(notes, 'Master password changed', password)) {
              setDialog(null);
            }
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title="Delete this note?"
          action="Delete note"
          busy={busy}
          onConfirm={async () => {
            const rest = notes.filter((note) => note.id !== dialog.note.id);
            if (await store(rest, 'Note deleted')) {
              setDialog(null);
              newNoteRef.current?.focus();
            }
          }}
          onClose={() => setDialog(null)}
        >
          "{dialog.note.title}" will be gone for good, unless it is in a backup
          you exported.
        </ConfirmDialog>
      )}
      {dialog?.kind === 'replace' && (
        <ConfirmDialog
          title="Replace your notes?"
          action="Replace notes"
          onConfirm={() => restore(dialog.payload)}
          onClose={() => setDialog(null)}
        >
          The backup takes the place of every note stored in this browser. They
          are not merged. Export a backup of the current notes first if you
          might want them.
        </ConfirmDialog>
      )}
      {dialog?.kind === 'discard' && (
        <ConfirmDialog
          title="Discard your changes?"
          action="Discard"
          onConfirm={() => {
            setDialog(null);
            closeEditor();
          }}
          onClose={() => setDialog(null)}
        >
          What you typed has not been saved.
        </ConfirmDialog>
      )}
    </ToolLayout>
  );
}
