import React, { useId, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { Choices, Latch } from '../ui/Choices';
import { CopyButton } from '../ui/CopyButton';
import { Dial } from '../ui/Dial';
import { GroupedValue } from '../ui/GroupedValue';
import { RecentValues } from '../ui/RecentValues';
import { usePasswordDraw } from '../../hooks/usePasswordDraw';
import { useRecentValues } from '../../hooks/useRecentValues';
import { useModEnter } from '../../hooks/useModEnter';
import { useToast } from '../../hooks/useToast';
import { chunkValue } from '../../lib/chunkValue';
import { COMMON_SYMBOLS } from '../../lib/password';
import {
  LONG_PASSWORD,
  PASSWORD_LENGTH,
  symbolsOnly,
} from '../../lib/preferences';

const CHARACTERS_PER_GROUP = 4;

const CHARACTER_SETS = [
  { id: 'upper', label: 'Uppercase (A-Z)' },
  { id: 'lower', label: 'Lowercase (a-z)' },
  { id: 'numbers', label: 'Numbers (0-9)' },
  { id: 'symbols', label: 'Symbols' },
];

const SYMBOL_SETS = [
  {
    value: 'common',
    label: (
      <>
        Safe <code className="inline-code">{COMMON_SYMBOLS}</code>
      </>
    ),
  },
  { value: 'all', label: 'All symbols' },
  { value: 'custom', label: 'Only the ones I list' },
];

export function PasswordGenerator() {
  const showToast = useToast();
  const { settings, update, password, draw, bits, hasSets } = usePasswordDraw();
  const [recent, remember] = useRecentValues();
  const [spins, setSpins] = useState(0);
  const customId = useId();

  const drawNew = () => {
    if (!hasSets) return;
    remember(password);
    draw();
    setSpins(spins + 1);
    showToast('New password drawn');
  };
  useModEnter(drawNew);

  return (
    <ToolLayout
      title="Password Generator"
      description="Generate strong, random passwords instantly in your browser."
      canonical="/tools/password-generator"
      stage={
        <>
          <div
            className="password-room flex items-start justify-between gap-4"
            data-long={password.length > LONG_PASSWORD || undefined}
          >
            {hasSets ? (
              <GroupedValue
                key={password}
                groups={chunkValue(password, CHARACTERS_PER_GROUP)}
                markDigits
                className="animate-tumble min-w-0"
              />
            ) : (
              <p className="text-lg font-semibold">
                Switch on at least one character set
              </p>
            )}
            {password && (
              <CopyButton
                text={password}
                done="Password copied"
                title="Copy to clipboard"
                className="btn-icon btn-icon-plate"
              />
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="font-semibold">
              {hasSets &&
                `About ${Math.round(bits)} bits of entropy. Each extra bit doubles the guesses.`}
            </p>
            <button
              type="button"
              onClick={drawNew}
              aria-keyshortcuts="Control+Enter Meta+Enter"
              title="Ctrl or ⌘ Enter"
              aria-disabled={!hasSets}
              className="btn-plate w-full sm:w-auto"
            >
              <RefreshCw className="size-5" aria-hidden="true" /> New password
            </button>
          </div>
        </>
      }
    >
      <div className="panel flex flex-col items-center gap-8 p-5 sm:p-8 md:flex-row md:items-start">
        <Dial
          label="Length"
          unit="characters"
          value={settings.length}
          {...PASSWORD_LENGTH}
          major={8}
          spins={spins}
          onChange={(length) => update({ length })}
        />

        <div className="w-full flex-1 space-y-6">
          <fieldset>
            <legend className="label mb-2">Characters</legend>
            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
              {CHARACTER_SETS.map((set) => (
                <Latch
                  key={set.id}
                  checked={settings[set.id]}
                  onChange={(checked) => update({ [set.id]: checked })}
                >
                  {set.label}
                </Latch>
              ))}
            </div>
          </fieldset>

          {settings.symbols && (
            <Choices
              legend="Symbol set"
              options={SYMBOL_SETS}
              value={settings.symbolSet}
              onChange={(symbolSet) => update({ symbolSet })}
              className="sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2"
            />
          )}

          {settings.symbols && settings.symbolSet === 'custom' && (
            <div>
              <label htmlFor={customId} className="label mb-2">
                Symbols the site accepts
              </label>
              <input
                id={customId}
                type="text"
                value={settings.customSymbols}
                onChange={(event) =>
                  update({ customSymbols: symbolsOnly(event.target.value) })
                }
                className="field font-mono"
                placeholder="!@#"
                autoComplete="off"
                spellCheck={false}
                aria-describedby={`${customId}-hint`}
              />
              <p id={`${customId}-hint`} className="hint mt-2">
                {settings.customSymbols
                  ? 'Punctuation only. It is remembered for next time.'
                  : 'Nothing listed yet, so passwords have no symbols.'}
              </p>
            </div>
          )}

          <div>
            <Latch
              checked={settings.avoidLookalikes}
              onChange={(avoidLookalikes) => update({ avoidLookalikes })}
            >
              Leave out look-alikes
            </Latch>
            <p className="hint mt-2">
              Skips <code className="inline-code">0 O 1 l I |</code> for
              passwords you have to read out or type by hand.
            </p>
          </div>

          <RecentValues values={recent} noun="password" />
        </div>
      </div>
    </ToolLayout>
  );
}
