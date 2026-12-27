import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { Choices, Latch } from '../ui/Choices';
import { CopyButton } from '../ui/CopyButton';
import { Dial } from '../ui/Dial';
import { GroupedValue } from '../ui/GroupedValue';
import { RecentValues } from '../ui/RecentValues';
import { usePreference } from '../../hooks/usePreference';
import { useRecentValues } from '../../hooks/useRecentValues';
import { useModEnter } from '../../hooks/useModEnter';
import { useToast } from '../../hooks/useToast';
import { BITS_PER_WORD, drawWords, numberBits } from '../../lib/passphrase';
import { PASSPHRASE_WORDS } from '../../lib/preferences';

/** Below this an offline attack on a stolen password file is affordable. */
const COMFORTABLE_BITS = 60;

const SEPARATORS = [
  { value: ' ', label: 'Space' },
  { value: '-', label: 'Dash (-)' },
  { value: '_', label: 'Underscore (_)' },
  { value: '.', label: 'Dot (.)' },
];

export function PassphraseGenerator() {
  const showToast = useToast();
  const [settings, update] = usePreference('passphrase');
  const { wordCount, separator, capitalize, number } = settings;
  const [words, setWords] = useState([]);
  const [recent, remember] = useRecentValues();
  const [spins, setSpins] = useState(0);

  const passphrase = words.join(separator);
  const extraBits = number ? numberBits(wordCount) : 0;
  const bits = wordCount * BITS_PER_WORD + extraBits;

  // The separator is not a dependency: it changes how the words are joined,
  // and a phrase the user has started to like should survive that.
  const draw = useCallback(
    () => setWords(drawWords({ wordCount, capitalize, number })),
    [wordCount, capitalize, number]
  );

  useEffect(() => {
    draw();
  }, [draw]);

  const drawNew = () => {
    remember(passphrase);
    draw();
    setSpins(spins + 1);
    showToast('New passphrase drawn');
  };
  useModEnter(() => drawNew());

  return (
    <ToolLayout
      title="Passphrase Generator"
      description="Create memorable, secure passphrases from the EFF short wordlist."
      canonical="/tools/passphrase-generator"
      stage={
        <>
          <div className="value-room flex items-start justify-between gap-4 text-value">
            <GroupedValue
              key={words.join()}
              groups={words}
              separator={separator}
              className="animate-tumble min-w-0"
            />
            <CopyButton
              text={passphrase}
              done="Passphrase copied"
              label="Copy passphrase"
              className="btn-icon btn-icon-plate"
            />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold">
                About {Math.round(bits)} bits of entropy (
                {BITS_PER_WORD.toFixed(1)} bits per word
                {number && `, ${extraBits.toFixed(1)} for the number`}).
              </p>
              {bits < COMFORTABLE_BITS && (
                <p className="mt-1">
                  That is thin for anything you care about. Add a word or two.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={drawNew}
              aria-keyshortcuts="Control+Enter Meta+Enter"
              title="Ctrl or ⌘ Enter"
              className="btn-plate w-full sm:w-auto"
            >
              <RefreshCw className="size-5" aria-hidden="true" /> New passphrase
            </button>
          </div>
        </>
      }
    >
      <div className="panel flex flex-col items-center gap-8 p-5 sm:p-8 md:flex-row md:items-start">
        <Dial
          label="Length"
          unit="words"
          value={wordCount}
          {...PASSPHRASE_WORDS}
          major={1}
          spins={spins}
          onChange={(count) => update({ wordCount: count })}
        />

        <div className="w-full flex-1 space-y-6">
          <Choices
            legend="Between the words"
            options={SEPARATORS}
            value={separator}
            onChange={(value) => update({ separator: value })}
            className="grid-cols-2 md:grid-cols-1 xl:grid-cols-2"
          />
          <fieldset>
            <legend className="label mb-2">
              For sites with rules about characters
            </legend>
            <div className="grid gap-2">
              <Latch
                checked={capitalize}
                onChange={(checked) => update({ capitalize: checked })}
              >
                Start each word with a capital
              </Latch>
              <Latch
                checked={number}
                onChange={(checked) => update({ number: checked })}
              >
                Add a digit to one word
              </Latch>
            </div>
          </fieldset>

          <RecentValues values={recent} noun="passphrase" />
        </div>
      </div>
    </ToolLayout>
  );
}
