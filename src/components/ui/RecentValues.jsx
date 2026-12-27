import React from 'react';
import { History } from 'lucide-react';
import { CopyButton } from './CopyButton';

/**
 * Folded list of the values a generator replaced.
 *
 * @param {object} props
 * @param {string[]} props.values - Newest first
 * @param {string} props.noun - What one value is, such as "password"
 */
export function RecentValues({ values, noun }) {
  if (values.length === 0) return null;
  return (
    <details className="animate-arrive">
      <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-control font-semibold">
        <History className="size-5" aria-hidden="true" />
        Went past one you liked? ({values.length})
      </summary>
      <ul className="mt-2 space-y-2">
        {values.map((value, index) => (
          <li key={value} className="flex items-start gap-2">
            <span className="result value min-h-11 flex-1 px-3 py-2.5 text-sm leading-relaxed font-normal">
              {value}
            </span>
            <CopyButton
              text={value}
              done={`Earlier ${noun} copied`}
              label={`Copy earlier ${noun} ${index + 1}`}
              className="btn-icon btn-icon-framed"
            />
          </li>
        ))}
      </ul>
      <p className="hint mt-2">
        The last five you replaced. They are never stored and go when you leave
        this page.
      </p>
    </details>
  );
}
