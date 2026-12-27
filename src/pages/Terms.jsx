import React from 'react';
import { Link } from 'react-router-dom';
import { PageLayout } from '../components/PageLayout';
import { AlertTriangle, Shield } from 'lucide-react';

export function Terms() {
  return (
    <PageLayout
      title="Terms of Service"
      description="Terms of service for using our free, open-source security tools."
      canonical="/terms"
      engraving="sheets"
      lead={
        <>
          <h2 className="heading flex items-center gap-2.5 text-title">
            <AlertTriangle className="size-6 shrink-0" aria-hidden="true" />
            Quick Summary
          </h2>
          <p className="mt-3">
            <strong className="font-semibold">Use at your own risk.</strong>{' '}
            This is free software provided as-is. You are responsible for your
            master password. If you lose it, your encrypted notes are gone
            forever.
          </p>
        </>
      }
    >
      <section className="mb-12">
        <h2 className="heading mb-4 text-3xl">1. Acceptance</h2>
        <p className="leading-relaxed">
          By using this service, you agree to these Terms. It is a free,
          open-source tool running entirely in your browser. The source code is
          licensed under the{' '}
          <a
            href="https://github.com/rezalabs/strongroom/blob/main/LICENSE"
            className="text-link"
          >
            MIT License
          </a>
          , and these Terms cover use of the application as it is served here.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="heading mb-4 text-3xl">2. Your Responsibilities</h2>
        <div className="callout callout-danger mb-4">
          <Shield className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
          <div>
            <strong className="mb-2 block font-semibold">
              CRITICAL: Master Password
            </strong>
            <ul className="list-disc space-y-1 pl-5 text-ink marker:text-danger">
              <li>
                There is <strong className="font-semibold">NO</strong> password
                recovery mechanism
              </li>
              <li>
                We <strong className="font-semibold">CANNOT</strong> help you
                recover a lost master password
              </li>
              <li>
                If you lose it, your data is{' '}
                <strong className="font-semibold">
                  permanently inaccessible
                </strong>
              </li>
            </ul>
          </div>
        </div>
        <p className="leading-relaxed">
          You are responsible for securing your device and backing up your data
          with the Export backup feature in{' '}
          <Link to="/tools/secure-notes" className="text-link">
            Secure Notes
          </Link>
          .
        </p>
      </section>

      <section className="mb-12">
        <h2 className="heading mb-4 text-3xl">3. No Warranties</h2>
        <p className="mb-2 font-semibold uppercase">
          Provided "AS IS" without warranty of any kind.
        </p>
        <p className="leading-relaxed">
          We are not liable for any lost passwords, data loss, or damages
          arising from the use of this software.
        </p>
      </section>

      <section className="border-t border-line pt-5">
        <p className="text-sm text-ink-muted">
          <strong className="font-semibold">Last Updated:</strong> December 6,
          2026
        </p>
      </section>
    </PageLayout>
  );
}
