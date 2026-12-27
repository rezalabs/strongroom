import React from 'react';
import { Link } from 'react-router-dom';
import { PageLayout } from '../components/PageLayout';
import { Shield, CheckCircle2, X } from 'lucide-react';

function CheckList({ items }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5 leading-relaxed">
          <CheckCircle2
            className="mt-0.5 size-5 shrink-0 text-success"
            aria-hidden="true"
          />
          {item}
        </li>
      ))}
    </ul>
  );
}

export function Privacy() {
  return (
    <PageLayout
      title="Privacy Policy"
      description="Our strict privacy policy: We collect zero data. Everything runs locally in your browser."
      canonical="/privacy"
      engraving="rosette"
      lead={
        <>
          <h2 className="heading flex items-center gap-2.5 text-title">
            <Shield className="size-6 shrink-0" aria-hidden="true" />
            The Simple Truth
          </h2>
          <p className="mt-3 font-semibold">We collect ZERO data. Period.</p>
          <p className="mt-1">
            Everything runs in your browser. We don't track you, don't store
            anything, and literally can't access your data even if we wanted to.
          </p>
        </>
      }
    >
      <section className="mb-12">
        <h2 className="heading mb-4 text-3xl">1. Overview</h2>
        <p className="leading-relaxed">
          This Privacy Policy explains how Strongroom handles your information.
          Unlike most privacy policies, this one is simple:{' '}
          <strong className="font-semibold">
            we don't collect any data at all.
          </strong>
        </p>
      </section>

      <section className="mb-12">
        <h2 className="heading mb-4 text-3xl">2. Data Collection</h2>
        <h3 className="mb-2 text-lg font-semibold">What We Collect</h3>
        <p className="mb-3">
          <strong className="font-semibold">Nothing. Zero. Nada.</strong>
        </p>
        <ul className="mb-6 space-y-2">
          {[
            'No account creation',
            'No email addresses',
            'No names or personal identifiers',
            'No IP addresses',
            'No passwords collected',
            'No analytics',
          ].map((item) => (
            <li key={item} className="flex items-center gap-2.5">
              <X
                className="size-5 shrink-0 text-danger"
                strokeWidth={3}
                aria-hidden="true"
              />{' '}
              {item}
            </li>
          ))}
        </ul>
        <h3 className="mb-2 text-lg font-semibold">
          Why We Can't Collect Data
        </h3>
        <p className="mb-3">
          Our{' '}
          <Link to="/how-it-works" className="text-link">
            client-side architecture
          </Link>{' '}
          makes it technically impossible:
        </p>
        <CheckList
          items={[
            'All generation happens in your browser (Client-Side)',
            'Your master password never leaves your device',
            'We have no backend database for user data',
          ]}
        />
        <p className="mt-4 leading-relaxed">
          The application itself collects nothing. It is served by GitHub Pages,
          a third-party host that keeps its own request logs, including the
          address each request comes from, outside the application's control.
        </p>
        <p className="mt-3 leading-relaxed">
          Questions about this policy, and security reports, go to{' '}
          <a href="mailto:security@rezalabs.com" className="text-link">
            security@rezalabs.com
          </a>
          .
        </p>
      </section>

      <section className="mb-12">
        <h2 className="heading mb-4 text-3xl">3. Local Storage</h2>
        <p className="mb-3">
          If you use{' '}
          <Link to="/tools/secure-notes" className="text-link">
            Secure Notes
          </Link>
          :
        </p>
        <CheckList
          items={[
            "Notes are stored in your browser's localStorage",
            'They are encrypted with your master password using AES-GCM',
            'Only you can decrypt them',
            'You can export the encrypted backup and import it into another browser',
            'Clearing browser data deletes this storage, so keep a backup',
          ]}
        />
        <p className="mt-4 leading-relaxed">
          Strongroom also remembers your display and generator settings, such as
          the theme and the password length, in localStorage, and keeps a copy
          of its own program files in the browser cache so that it opens without
          a connection. Neither holds anything you generated. The only typed
          text among them is your own list of password symbols, if you make one,
          and it can contain punctuation only. Reset settings, under Display
          settings, removes the saved settings.
        </p>
      </section>

      <section className="border-t border-line pt-5">
        <p className="text-sm text-ink-muted">
          <strong className="font-semibold">Last Updated:</strong> December 26,
          2026
        </p>
      </section>
    </PageLayout>
  );
}
