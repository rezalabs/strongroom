import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { PageLayout } from '../components/PageLayout';

const DESTINATIONS = [
  { to: '/', label: 'Browse all tools' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/privacy', label: 'Privacy' },
];

export function NotFound() {
  return (
    <PageLayout
      title="Page Not Found"
      description="There is no page at this address. Browse the Strongroom security tools instead."
      engraving="maze"
      lead={
        <p>
          There is no page at this address. Check it for typos, or start from
          one of these pages.
        </p>
      }
    >
      <nav aria-label="Pages to visit instead">
        <ul className="space-y-2">
          {DESTINATIONS.map(({ to, label }) => (
            <li key={to}>
              <Link
                to={to}
                className="panel flex min-h-14 items-center justify-between gap-4 px-5 text-lg font-semibold transition-colors duration-(--quick) hover:bg-tint"
              >
                {label}
                <ChevronRight className="size-5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </PageLayout>
  );
}
