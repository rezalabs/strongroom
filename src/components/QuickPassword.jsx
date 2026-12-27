import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Dial } from './ui/Dial';
import { Engraving } from './ui/Engraving';
import { CopyButton } from './ui/CopyButton';
import { GroupedValue } from './ui/GroupedValue';
import { usePasswordDraw } from '../hooks/usePasswordDraw';
import { chunkValue } from '../lib/chunkValue';
import { LONG_PASSWORD, PASSWORD_LENGTH } from '../lib/preferences';

/**
 * A password ready to copy on the home page, for the most common reason to
 * open the site. It follows the settings of the Password Generator.
 */
export function QuickPassword() {
  const { settings, update, password, draw, hasSets } = usePasswordDraw();
  const [spins, setSpins] = useState(0);

  return (
    <section
      data-ink="vault"
      aria-labelledby="quick-password"
      className="plate tool-body wall-quick flex flex-col gap-5 p-5 sm:p-7"
    >
      <div className="plate-art">
        <Engraving name="safe" />
      </div>
      <h2 id="quick-password" className="heading text-title sm:text-3xl">
        {hasSets
          ? 'Need a password? Take this one.'
          : 'No characters to draw from'}
      </h2>

      <div
        className="password-room"
        data-long={password.length > LONG_PASSWORD || undefined}
      >
        {hasSets ? (
          <GroupedValue
            key={password}
            groups={chunkValue(password, 4)}
            markDigits
            className="animate-tumble"
          />
        ) : (
          <p className="text-base">
            Every character set is switched off. Switch one on in the Password
            Generator and this fills itself.
          </p>
        )}
      </div>

      <div className="mt-auto flex flex-col items-center gap-6 min-[34rem]:flex-row min-[34rem]:items-end min-[34rem]:justify-between">
        <Dial
          label="Length"
          unit="characters"
          value={settings.length}
          {...PASSWORD_LENGTH}
          major={8}
          spins={spins}
          onChange={(length) => update({ length })}
        />
        {hasSets && (
          <div className="flex w-full flex-col gap-2 min-[34rem]:w-52">
            <CopyButton
              text={password}
              done="Password copied"
              className="btn-plate"
            >
              Copy password
            </CopyButton>
            <button
              type="button"
              className="btn-plate-quiet"
              onClick={() => {
                draw();
                setSpins(spins + 1);
              }}
            >
              <RefreshCw className="size-5" aria-hidden="true" />
              Draw another
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
