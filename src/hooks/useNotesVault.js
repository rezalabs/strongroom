import { useCallback, useEffect, useRef, useState } from 'react';
import { CryptoUtils } from '../lib/crypto';
import { validateNotesData } from '../lib/notes';
import { getPreference } from '../lib/preferences';

const STORAGE_KEY = 'strongroom_notes_v1';

/** Long enough to read a note and act on it, short enough for a walk away. */
const IDLE_LOCK_MS = 5 * 60 * 1000;

/** Enough to paste a note elsewhere and come back. Only for those who ask. */
const AWAY_GRACE_MS = 60 * 1000;

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel'];

/**
 * @typedef {'away' | 'gone' | 'idle' | 'changed' | 'asked' | null} LockReason
 */

/**
 * The encrypted notes in localStorage and the session that has them open.
 *
 * `notes` is null while the vault is locked. The master password is held in
 * memory for as long as it is open, because every save encrypts the whole
 * vault again, and is dropped the moment it locks. Before the first save
 * there is no vault and no password; `isNew` marks that state, and the first
 * save must bring the password.
 */
export function useNotesVault() {
  const [notes, setNotes] = useState(() =>
    localStorage.getItem(STORAGE_KEY) ? null : []
  );
  const [isNew, setIsNew] = useState(notes !== null);
  const [lockReason, setLockReason] = useState(
    /** @type {LockReason} */ (null)
  );
  const password = useRef('');

  const lock = useCallback((/** @type {LockReason} */ reason) => {
    password.current = '';
    setNotes(null);
    setLockReason(reason);
  }, []);

  /**
   * Opens the session once a key derivation finishes. That takes long enough
   * for the user to switch tabs, in which case the vault stays shut.
   */
  const open = useCallback(
    (openedNotes, openedPassword) => {
      setIsNew(false);
      if (document.hidden) {
        lock('away');
        return;
      }
      password.current = openedPassword;
      setNotes(openedNotes);
      setLockReason(null);
    },
    [lock]
  );

  /**
   * @param {string} candidate
   * @throws {Error} When the password is wrong or the data is damaged
   */
  const unlock = useCallback(
    async (candidate) => {
      const raw = localStorage.getItem(STORAGE_KEY);
      const decrypted = await CryptoUtils.decrypt(JSON.parse(raw), candidate);
      open(validateNotesData(decrypted), candidate);
    },
    [open]
  );

  /**
   * Encrypts and stores the notes with a fresh salt.
   * @param {import('../lib/notes').NoteItem[]} updated
   * @param {string} [newPassword] - Sets or replaces the master password
   */
  const save = useCallback(
    async (updated, newPassword) => {
      const key = newPassword ?? password.current;
      // An empty key here would store the notes under no password at all.
      if (!key) throw new Error('The vault is locked');
      const salt = window.crypto.getRandomValues(new Uint8Array(16));
      const encrypted = await CryptoUtils.encrypt(
        updated,
        key,
        CryptoUtils.bufferToBase64(salt)
      );
      localStorage.setItem(STORAGE_KEY, JSON.stringify(encrypted));
      open(updated, key);
    },
    [open]
  );

  /** @returns {string | null} The stored ciphertext, as exported to a backup */
  const readBackup = useCallback(() => localStorage.getItem(STORAGE_KEY), []);

  /** @param {import('../lib/notes').EncryptedPayload} payload */
  const restoreBackup = useCallback(
    (payload) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      setIsNew(false);
      lock(null);
    },
    [lock]
  );

  const checkPassword = useCallback(
    (candidate) => candidate === password.current,
    []
  );

  const isUnlocked = notes !== null && !isNew;

  // Lock when the tab is hidden, when nobody is there, and when another tab
  // stored a different version, which a save from here would overwrite.
  useEffect(() => {
    if (!isUnlocked) return undefined;

    let timer;
    const restartTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => lock('idle'), IDLE_LOCK_MS);
    };
    let awayTimer;
    let leftAt = null;
    const handleVisibility = () => {
      if (document.hidden) {
        if (!getPreference('notes').grace) {
          lock('away');
          return;
        }
        leftAt = Date.now();
        awayTimer = setTimeout(() => lock('gone'), AWAY_GRACE_MS);
      } else if (leftAt !== null) {
        clearTimeout(awayTimer);
        // A sleeping device or a throttled tab can hold the timer back, so
        // the clock has the last word.
        if (Date.now() - leftAt >= AWAY_GRACE_MS) lock('gone');
        leftAt = null;
      }
    };

    restartTimer();
    ACTIVITY_EVENTS.forEach((name) =>
      window.addEventListener(name, restartTimer, { passive: true })
    );
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearTimeout(timer);
      clearTimeout(awayTimer);
      ACTIVITY_EVENTS.forEach((name) =>
        window.removeEventListener(name, restartTimer)
      );
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isUnlocked, lock]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      if (localStorage.getItem(STORAGE_KEY)) {
        setIsNew(false);
        lock('changed');
      } else {
        password.current = '';
        setIsNew(true);
        setNotes([]);
        setLockReason(null);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [lock]);

  return {
    notes,
    isNew,
    lockReason,
    lock,
    unlock,
    save,
    checkPassword,
    readBackup,
    restoreBackup,
  };
}
