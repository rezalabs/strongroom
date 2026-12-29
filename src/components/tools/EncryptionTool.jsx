import React, { useState, useId } from 'react';
import { AlertCircle, Lock, Unlock } from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { Callout } from '../ui/Callout';
import { CopyButton } from '../ui/CopyButton';
import { PassphraseWarning } from '../ui/PassphraseWarning';
import { PasswordField } from '../ui/PasswordField';
import { Segments } from '../ui/Segments';
import { useAutoHeight } from '../../hooks/useAutoHeight';
import { useToast } from '../../hooks/useToast';
import { CryptoUtils } from '../../lib/crypto';

const MODES = [
  { id: 'encrypt', label: 'Encrypt' },
  { id: 'decrypt', label: 'Decrypt' },
];

const COPY = {
  encrypt: {
    inputLabel: 'Text to encrypt',
    placeholder: 'What needs locking up?',
    action: 'Encrypt text',
    busy: 'Encrypting',
    done: 'Text encrypted',
    icon: Lock,
  },
  decrypt: {
    inputLabel: 'Encrypted text',
    placeholder: 'Paste the encrypted text',
    action: 'Decrypt text',
    busy: 'Decrypting',
    done: 'Text decrypted',
    icon: Unlock,
  },
};

const NOT_CIPHERTEXT =
  "That isn't Strongroom ciphertext. Paste the whole encrypted text.";

/** Validates that a string is standard base64, the encoding the encrypt mode emits. */
const isValidBase64 = (str) => /^[A-Za-z0-9+/]*={0,2}$/.test(str);

async function encryptText(text, password) {
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const result = await CryptoUtils.encrypt(
    text,
    password,
    CryptoUtils.bufferToBase64(salt)
  );
  return btoa(JSON.stringify(result));
}

async function decryptText(text, password) {
  return CryptoUtils.decrypt(JSON.parse(atob(text)), password);
}

function Result({ output, children }) {
  const outputId = useId();
  const fieldRef = useAutoHeight(output);
  return (
    <div className="animate-arrive">
      <label htmlFor={outputId} className="label mb-2">
        Result
      </label>
      <textarea
        ref={fieldRef}
        id={outputId}
        readOnly
        value={output}
        spellCheck={false}
        className="result block max-h-96 min-h-28 w-full resize-y px-3.5 py-3 leading-relaxed"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton
          text={output}
          done="Result copied"
          title="Copy result"
          className="btn-secondary"
        >
          Copy
        </CopyButton>
        {children}
      </div>
    </div>
  );
}

export function EncryptionTool() {
  const showToast = useToast();
  const inputId = useId();
  const passwordId = useId();
  const warningId = useId();
  const [mode, setMode] = useState('encrypt');
  const [input, setInput] = useState('');
  const [password, setPassword] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const copy = COPY[mode];
  const isEncrypting = mode === 'encrypt';

  const startOver = (nextMode, nextInput) => {
    setMode(nextMode);
    setInput(nextInput);
    setOutput('');
    setError('');
  };

  const fail = (message) => {
    setOutput('');
    setError(message);
    showToast(message, 'error');
  };

  const process = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!input || !password) {
      showToast('Add some text and a passphrase first', 'error');
      document.getElementById(input ? passwordId : inputId).focus();
      return;
    }
    if (!isEncrypting && !isValidBase64(input.trim())) {
      fail(NOT_CIPHERTEXT);
      return;
    }

    setError('');
    setBusy(true);
    try {
      setOutput(
        isEncrypting
          ? await encryptText(input, password)
          : await decryptText(input.trim(), password)
      );
      showToast(copy.done);
    } catch {
      fail(
        isEncrypting
          ? "Couldn't encrypt that. Reload the page and try again."
          : "Couldn't decrypt. The passphrase is wrong, or part of the text is missing."
      );
    } finally {
      setBusy(false);
    }
  };

  const Icon = copy.icon;
  return (
    <ToolLayout
      title="Encryption Tool"
      description="Encrypt and decrypt sensitive text securely using AES-GCM."
      canonical="/tools/encryption-tool"
      locked={isEncrypting && output !== ''}
      stage={
        // The fields are frozen while a key is derived, so the result always
        // belongs to the text above it.
        <fieldset disabled={busy} className="space-y-4">
          <legend className="sr-only">Text</legend>
          <Segments
            label="What to do"
            options={MODES}
            value={mode}
            onChange={(next) => startOver(next, input)}
          />
          <div>
            <label htmlFor={inputId} className="label mb-2">
              {copy.inputLabel}
            </label>
            <textarea
              id={inputId}
              value={input}
              onChange={(e) => startOver(mode, e.target.value)}
              className={`field block min-h-36 resize-y ${
                isEncrypting ? '' : 'font-mono break-all'
              }`}
              placeholder={copy.placeholder}
              spellCheck={isEncrypting}
            />
          </div>
        </fieldset>
      }
    >
      <form onSubmit={process} className="panel space-y-5 p-5 sm:p-8">
        <div>
          <label htmlFor={passwordId} className="label mb-2">
            Passphrase
          </label>
          <PasswordField
            id={passwordId}
            value={password}
            readOnly={busy}
            onChange={(e) => {
              setPassword(e.target.value);
              setOutput('');
              setError('');
            }}
            placeholder={
              isEncrypting
                ? 'You need this again to decrypt'
                : 'The one it was encrypted with'
            }
            aria-describedby={isEncrypting ? warningId : undefined}
          />
          {isEncrypting && (
            <PassphraseWarning id={warningId} password={password} />
          )}
        </div>

        <button
          type="submit"
          aria-disabled={busy}
          aria-busy={busy}
          className="btn-primary w-full"
        >
          {busy ? (
            <span className="wheel" aria-hidden="true" />
          ) : (
            <Icon className="size-5" aria-hidden="true" />
          )}
          {busy ? copy.busy : copy.action}
        </button>

        {error && (
          <Callout tone="danger" icon={AlertCircle}>
            {error}
          </Callout>
        )}

        {output && (
          <Result output={output}>
            {isEncrypting && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => startOver('decrypt', output)}
              >
                <Unlock className="size-5" aria-hidden="true" />
                Try decrypting it
              </button>
            )}
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                startOver(mode, '');
                setPassword('');
              }}
            >
              Clear everything
            </button>
          </Result>
        )}
      </form>
    </ToolLayout>
  );
}
