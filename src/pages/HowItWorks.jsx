import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageLayout } from '../components/PageLayout';
import { useToast } from '../hooks/useToast';
import { CryptoUtils } from '../lib/crypto';
import {
  Shield,
  Cpu,
  Database,
  WifiOff,
  AlertTriangle,
  Lock,
  FileKey2,
} from 'lucide-react';

const SPECS = [
  { label: 'Algorithm', val: 'AES-GCM 256-bit' },
  { label: 'Key Derivation', val: 'PBKDF2-SHA256' },
  { label: 'Iterations', val: '600,000' },
  { label: 'IV (Nonce)', val: '12 random bytes per save' },
  { label: 'Salt', val: '16 random bytes per save' },
];

/** Each section wears the ink of the tool it explains. */
function SectionHeading({ icon: Icon, ink, children }) {
  return (
    <h2 className="heading mb-5 flex items-center gap-3 text-3xl sm:text-4xl">
      <span data-ink={ink} className="contents">
        <span className="ink-chip size-10">
          <Icon className="size-5.5" aria-hidden="true" />
        </span>
      </span>
      {children}
    </h2>
  );
}

const SAMPLE_ENVELOPE = `{"cipher":"a8f9c2...","iv":"b2x9...","salt":"f8d..."}`;
const DEMO_WORD = 'hello';

/** 16 bytes as base64: the form of a stored salt, and here also a password. */
function randomBase64() {
  return CryptoUtils.bufferToBase64(
    window.crypto.getRandomValues(new Uint8Array(16))
  );
}

/**
 * Shows what storage holds. The sample is shortened; the button replaces it
 * with a real envelope, made by the code that encrypts the notes.
 */
function EnvelopeDemo() {
  const showToast = useToast();
  const [envelope, setEnvelope] = useState(null);
  const [busy, setBusy] = useState(false);

  const encrypt = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setEnvelope(
        await CryptoUtils.encrypt(DEMO_WORD, randomBase64(), randomBase64())
      );
    } catch {
      showToast("This browser couldn't run the example", 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="result px-3.5 py-3 text-sm leading-relaxed">
        {envelope ? JSON.stringify(envelope) : SAMPLE_ENVELOPE}
      </div>
      <p className="hint mt-2" aria-live="polite">
        {envelope &&
          `That is the word "${DEMO_WORD}", encrypted a moment ago. Do it again and all three parts change.`}
      </p>
      <button
        type="button"
        onClick={encrypt}
        aria-disabled={busy}
        aria-busy={busy}
        className="btn-secondary btn-small mt-3"
      >
        {busy && <span className="wheel" aria-hidden="true" />}
        {envelope ? 'Encrypt it again' : 'Make a real one'}
      </button>
    </>
  );
}

export function HowItWorks() {
  return (
    <PageLayout
      title="How It Works & Security Model"
      description="Deep dive into the client-side security architecture, local cryptography, and zero-knowledge design."
      canonical="/how-it-works"
      engraving="safe"
      lead={
        <p>
          Traditional security tools send your secrets to their servers. We
          don't.
          <br />
          <strong className="font-semibold">
            We never see, store, or transmit your data.
          </strong>
        </p>
      }
    >
      <ul className="mb-12 space-y-7">
        {[
          {
            icon: WifiOff,
            title: 'Local By Design',
            desc: 'Every operation runs in your browser. Calculations never require a network request, so your secrets never leave the tab.',
          },
          {
            icon: Database,
            title: 'Zero Database',
            desc: 'There is no backend database. Secure Notes live only in your browser localStorage, encrypted with your passphrase. Generated passwords and passphrases are not stored at all.',
          },
          {
            icon: Cpu,
            title: 'Web Crypto API',
            desc: "We don't roll our own crypto. We use the browser's native Web Crypto API for every cryptographic operation.",
          },
        ].map((item) => (
          <li key={item.title} className="flex gap-4">
            <item.icon
              className="mt-0.5 size-8 shrink-0 text-ink-text"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <div>
              <h2 className="heading text-title">{item.title}</h2>
              <p className="mt-1.5 leading-relaxed">{item.desc}</p>
            </div>
          </li>
        ))}
      </ul>

      <p className="mb-8 leading-relaxed">
        The project is open source on{' '}
        <a href="https://github.com/rezalabs/strongroom" className="text-link">
          GitHub
        </a>
        . While we use the standard cryptographic primitives the browser
        provides through the Web Crypto API, you are encouraged to review the
        code yourself. Our{' '}
        <Link to="/privacy" className="text-link">
          Privacy Policy
        </Link>{' '}
        explains what we collect: nothing.
      </p>

      <nav aria-label="On this page" className="panel mb-14 p-5">
        <p className="label mb-2">On this page</p>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 [&_a]:inline-flex [&_a]:min-h-8 [&_a]:items-center">
          <li>
            <a href="#randomness" className="text-link">
              Randomness you can trust
            </a>
          </li>
          <li>
            <a href="#password-strength" className="text-link">
              Password strength, honestly
            </a>
          </li>
          <li>
            <a href="#secure-notes" className="text-link">
              Encrypted local notes
            </a>
          </li>
          <li>
            <a href="#encryption-tool" className="text-link">
              Encryption tool
            </a>
          </li>
        </ul>
      </nav>

      <section id="randomness" className="mb-14">
        <SectionHeading icon={FileKey2} ink="passphrase-generator">
          Randomness You Can Trust
        </SectionHeading>
        <p className="mb-5 leading-relaxed">
          Not all "random" is created equal. Most basic apps use{' '}
          <code className="inline-code">Math.random()</code>, which is
          predictable. We use <strong className="font-semibold">CSPRNG</strong>{' '}
          (Cryptographically Secure Pseudo-Random Number Generators) through{' '}
          <code className="inline-code">window.crypto.getRandomValues</code>.
          The strength of the result is measured in bits of entropy: each
          additional bit doubles the number of guesses an attacker needs.
        </p>
        <div className="grid gap-3 md:grid-cols-2">
          <div className="panel p-5">
            <h3 className="mb-1.5 text-lg font-semibold">
              <Link to="/tools/password-generator" className="text-link">
                Password Generator
              </Link>
            </h3>
            <p className="leading-relaxed">
              Every character is drawn with cryptographically secure random
              values, and each set you enable is guaranteed at least one
              character, so a site's composition rule cannot reject the result.
              Longer passwords with more character classes produce more entropy.
            </p>
          </div>
          <div className="panel p-5">
            <h3 className="mb-1.5 text-lg font-semibold">
              <Link to="/tools/passphrase-generator" className="text-link">
                Passphrase Generator
              </Link>
            </h3>
            <p className="leading-relaxed">
              Words come from the 1296-word EFF short wordlist, so every word
              adds about 10.3 bits of entropy. The default eight words provide
              roughly 83 bits, and the tool shows the live estimate as you
              change the word count.
            </p>
          </div>
        </div>
      </section>

      <section id="password-strength" className="mb-14">
        <SectionHeading icon={Shield} ink="password-strength">
          Password Strength, Honestly
        </SectionHeading>
        <p className="mb-5 leading-relaxed">
          The{' '}
          <Link to="/tools/password-strength" className="text-link">
            Password Strength
          </Link>{' '}
          analyzer combines length and character variety with a list of 994
          common passwords, repeated-block detection, sequences, keyboard
          patterns, and word-plus-year suffixes. It then reports the estimated
          entropy and specific suggestions. Because it reads characters, it can
          overrate word-based phrases; phrases recognized as words from the EFF
          short wordlist are estimated by their words instead.
        </p>
        <div className="callout callout-warning">
          <AlertTriangle
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <strong className="font-semibold">This is an estimate.</strong>
            <p className="mt-1 text-ink">
              A heuristic cannot prove a password is safe. It catches obvious
              weaknesses, not every dictionary word or targeted attack. Prefer a
              long random password or a multi-word passphrase.
            </p>
          </div>
        </div>
      </section>

      <section id="secure-notes" className="mb-14">
        <SectionHeading icon={Lock} ink="secure-notes">
          Encrypted Local Notes
        </SectionHeading>
        <p className="mb-5 leading-relaxed">
          <Link to="/tools/secure-notes" className="text-link">
            Secure Notes
          </Link>{' '}
          stores an encrypted blob in your browser localStorage, on the device
          where you created it. Nothing is written in plaintext, and nothing is
          sent anywhere. Notes are encrypted with AES-GCM, an authenticated
          encryption algorithm, using a key derived from your master password
          with PBKDF2, a key-derivation function that repeatedly hashes the
          password to slow down guessing.
        </p>
        <p className="mb-5 leading-relaxed">
          Every save also generates two random values. The{' '}
          <strong className="font-semibold">salt</strong> is mixed into the key
          derivation, so two people with the same master password still get
          different keys. The <strong className="font-semibold">IV</strong>{' '}
          (initialization vector, also called a nonce) makes the same note
          encrypt to different ciphertext each time. Both are stored beside the
          encrypted data because decryption needs them, and neither is secret.
        </p>
        <div className="grid gap-5">
          <div>
            <h3 className="mb-2 text-lg font-semibold">Encryption Specs</h3>
            <dl className="divide-y divide-line">
              {SPECS.map((item) => (
                <div
                  key={item.label}
                  className="flex justify-between gap-4 py-2"
                >
                  <dt className="text-ink-muted">{item.label}</dt>
                  <dd className="text-right font-semibold tabular-nums">
                    {item.val}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="panel p-5">
            <h3 className="mb-1.5 text-lg font-semibold">
              What if my device is stolen?
            </h3>
            <p className="mb-3 leading-relaxed">
              An attacker reading localStorage sees only an encrypted envelope.
              Without your master password, the notes cannot be decrypted.
            </p>
            <EnvelopeDemo />
          </div>
        </div>
        <div className="callout callout-danger mt-5">
          <AlertTriangle
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <div>
            <strong className="font-semibold">There is no recovery.</strong>
            <p className="mt-1 text-ink">
              If you forget the master password, the notes are gone, and
              clearing your browser data deletes them permanently. Use Export
              backup to download the encrypted file and keep it somewhere safe.
              To use your notes on another device, move the backup securely and
              use Import backup there.
            </p>
          </div>
        </div>
      </section>

      <section id="encryption-tool" className="mb-14">
        <SectionHeading icon={Shield} ink="encryption-tool">
          Encryption Tool
        </SectionHeading>
        <p className="leading-relaxed">
          The{' '}
          <Link to="/tools/encryption-tool" className="text-link">
            Encryption Tool
          </Link>{' '}
          applies the same AES-GCM 256-bit encryption used for Secure Notes to
          any text you paste, deriving the key from your passphrase with PBKDF2.
          The resulting string can be decrypted only with the same passphrase.
          It is designed for one-off messages, not for syncing or storing data
          automatically.
        </p>
      </section>

      <section className="border-t border-line pt-5">
        <p className="text-sm text-ink-muted">
          <strong className="font-semibold">Last Updated:</strong> December 27,
          2026
        </p>
      </section>
    </PageLayout>
  );
}
