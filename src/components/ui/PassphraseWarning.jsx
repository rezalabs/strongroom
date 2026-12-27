import React from 'react';
import { analyzePassword } from '../../lib/passwordStrength';

/** Score from which the strength estimate no longer calls a password weak. */
const ACCEPTABLE_SCORE = 2;

/**
 * Says so when a password that protects data is weak. It informs and never
 * blocks, because the estimate is only an estimate.
 *
 * @param {{ password: string, id?: string }} props
 */
export function PassphraseWarning({ password, id }) {
  const { score, warning } = analyzePassword(password);
  const isWeak = password !== '' && score < ACCEPTABLE_SCORE;
  return (
    <p id={id} className="mt-2 min-h-5 text-sm">
      {isWeak && (
        <span className="font-semibold text-warning">
          {warning ?? 'This is short enough to guess.'} Anyone who gets the
          encrypted text can keep trying, so make it longer.
        </span>
      )}
    </p>
  );
}
