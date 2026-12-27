import React, { useId, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Dialog } from '../ui/Dialog';
import { PassphraseWarning } from '../ui/PassphraseWarning';
import { PasswordField } from '../ui/PasswordField';

/** The way out comes first, so it is what Enter reaches by accident. */
function DialogActions({ onClose, busy, children }) {
  return (
    <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onClose}
        aria-disabled={busy}
        className="btn-secondary"
      >
        Cancel
      </button>
      {children}
    </div>
  );
}

/**
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.action - Label of the button that goes ahead
 * @param {boolean} [props.busy]
 * @param {() => void} props.onConfirm
 * @param {() => void} props.onClose
 * @param {React.ReactNode} props.children - What will happen
 */
export function ConfirmDialog({
  title,
  action,
  busy = false,
  onConfirm,
  onClose,
  children,
}) {
  const close = () => {
    if (!busy) onClose();
  };
  return (
    <Dialog title={title} onClose={close}>
      <p className="break-words">{children}</p>
      <DialogActions onClose={close} busy={busy}>
        <button
          type="button"
          onClick={() => {
            if (!busy) onConfirm();
          }}
          aria-disabled={busy}
          aria-busy={busy}
          className="btn-primary btn-danger"
        >
          {busy && <span className="wheel" aria-hidden="true" />}
          {action}
        </button>
      </DialogActions>
    </Dialog>
  );
}

/**
 * Asks for a new master password twice. A typing mistake here would lock the
 * notes with a password nobody knows, and there is no way to recover one.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.action
 * @param {(candidate: string) => boolean} [props.checkCurrent] - When given, the current password is asked for and checked
 * @param {boolean} props.busy
 * @param {(password: string) => void} props.onSubmit
 * @param {() => void} props.onClose
 */
export function NewPasswordDialog({
  title,
  action,
  checkCurrent,
  busy,
  onSubmit,
  onClose,
}) {
  const id = useId();
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [repeated, setRepeated] = useState('');
  const [error, setError] = useState('');

  const close = () => {
    if (!busy) onClose();
  };

  const submit = (event) => {
    event.preventDefault();
    if (busy) return;
    if (checkCurrent && !checkCurrent(current)) {
      setError('The current password is not right.');
    } else if (!password) {
      setError('Type a new password.');
    } else if (password !== repeated) {
      setError('The two passwords are different. Type them again.');
    } else {
      setError('');
      onSubmit(password);
    }
  };

  return (
    <Dialog title={title} onClose={close}>
      <form onSubmit={submit}>
        {checkCurrent && (
          <div className="mb-4">
            <label htmlFor={`${id}-current`} className="label mb-2">
              Current password
            </label>
            <PasswordField
              id={`${id}-current`}
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
            />
          </div>
        )}
        <label htmlFor={`${id}-new`} className="label mb-2">
          Master password
        </label>
        <PasswordField
          id={`${id}-new`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          aria-describedby={`${id}-warning`}
        />
        <PassphraseWarning id={`${id}-warning`} password={password} />

        <label htmlFor={`${id}-repeat`} className="label mt-2 mb-2">
          The same again
        </label>
        <PasswordField
          id={`${id}-repeat`}
          value={repeated}
          onChange={(e) => setRepeated(e.target.value)}
          autoComplete="new-password"
        />

        <p role="alert" className="mt-3 font-semibold text-danger empty:hidden">
          {error}
        </p>

        <div className="callout callout-warning mt-4">
          <AlertTriangle
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <p className="text-sm">
            <strong className="font-semibold">There is no recovery.</strong>{' '}
            Forget it and the notes stay locked for good.
            {checkCurrent && ' Older backups keep the old password.'}
          </p>
        </div>

        <DialogActions onClose={close} busy={busy}>
          <button
            type="submit"
            aria-disabled={busy}
            aria-busy={busy}
            className="btn-primary"
          >
            {busy && <span className="wheel" aria-hidden="true" />}
            {action}
          </button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
