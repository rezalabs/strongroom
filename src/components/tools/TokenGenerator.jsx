import React, { useCallback, useEffect, useId, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { Choices } from '../ui/Choices';
import { CopyButton } from '../ui/CopyButton';
import { Dial } from '../ui/Dial';
import { RecentValues } from '../ui/RecentValues';
import { useAutoHeight } from '../../hooks/useAutoHeight';
import { usePreference } from '../../hooks/usePreference';
import { useRecentValues } from '../../hooks/useRecentValues';
import { useModEnter } from '../../hooks/useModEnter';
import { useToast } from '../../hooks/useToast';
import { TOKEN_COUNTS, TOKEN_LENGTH } from '../../lib/preferences';
import { downloadText } from '../../lib/files';
import { buildToken, tokenBits } from '../../lib/token';

const COUNT_OPTIONS = TOKEN_COUNTS.map((value) => ({
  value,
  label: String(value),
}));

/** The one-token view: a field, so the value can also be selected by hand. */
function SingleToken({ token }) {
  const tokenId = useId();
  const fieldRef = useAutoHeight(token);
  return (
    <div>
      <label htmlFor={tokenId} className="label mb-2">
        Token
      </label>
      <div className="flex items-start gap-3">
        <textarea
          ref={fieldRef}
          id={tokenId}
          rows={1}
          value={token}
          readOnly
          spellCheck={false}
          className="field block flex-1 resize-none overflow-hidden font-mono text-lg font-semibold break-all"
        />
        <CopyButton
          text={token}
          done="Token copied"
          title="Copy to clipboard"
          className="btn-icon btn-icon-plate"
        />
      </div>
    </div>
  );
}

function TokenList({ tokens }) {
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="label whitespace-nowrap">{tokens.length} tokens</h2>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => downloadText('tokens.txt', `${tokens.join('\n')}\n`)}
            className="btn-plate-quiet btn-small"
          >
            <Download className="size-5" aria-hidden="true" /> Save .txt
          </button>
          <CopyButton
            text={tokens.join('\n')}
            done={`${tokens.length} tokens copied, one per line`}
            className="btn-plate-quiet btn-small"
          >
            Copy all
          </CopyButton>
        </div>
      </div>
      <ol className="space-y-2">
        {tokens.map((token, index) => (
          <li key={token} className="flex items-start gap-3">
            <span className="field value flex-1 text-[0.9375rem]">{token}</span>
            <CopyButton
              text={token}
              done="Token copied"
              label={`Copy token ${index + 1}`}
              className="btn-icon btn-icon-plate"
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

export function TokenGenerator() {
  const showToast = useToast();
  const typeId = useId();
  const [{ type, length, count }, update] = usePreference('token');
  const [tokens, setTokens] = useState([]);
  const [recent, remember] = useRecentValues();
  const [spins, setSpins] = useState(0);
  const isBatch = tokens.length > 1;

  const draw = useCallback(
    () =>
      setTokens(Array.from({ length: count }, () => buildToken(type, length))),
    [type, length, count]
  );

  useEffect(() => {
    draw();
  }, [draw]);

  const drawNew = () => {
    if (!isBatch) remember(tokens[0]);
    draw();
    setSpins(spins + 1);
    showToast(isBatch ? 'New tokens drawn' : 'New token drawn');
  };
  useModEnter(() => drawNew());

  return (
    <ToolLayout
      title="Token Generator"
      description="Generate UUIDs, random tokens, and API keys securely."
      canonical="/tools/token-generator"
      stage={
        <>
          {isBatch ? (
            <TokenList tokens={tokens} />
          ) : (
            <SingleToken token={tokens[0] ?? ''} />
          )}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="font-semibold">
              {Math.floor(tokenBits(type, length))} random bits
              {isBatch && ' in each'}
            </p>
            <button
              type="button"
              onClick={drawNew}
              aria-keyshortcuts="Control+Enter Meta+Enter"
              title="Ctrl or ⌘ Enter"
              className="btn-plate w-full sm:w-auto"
            >
              <RefreshCw className="size-5" aria-hidden="true" />{' '}
              {isBatch ? 'New tokens' : 'New token'}
            </button>
          </div>
        </>
      }
    >
      <div className="panel flex flex-col items-center gap-8 p-5 sm:p-8 md:flex-row md:items-start">
        {type !== 'uuid' && (
          <Dial
            label="Length"
            unit="characters"
            value={length}
            {...TOKEN_LENGTH}
            major={8}
            spins={spins}
            onChange={(value) => update({ length: value })}
          />
        )}

        <div className="w-full flex-1 space-y-6">
          <div>
            <label htmlFor={typeId} className="label mb-2">
              Type
            </label>
            <select
              id={typeId}
              value={type}
              onChange={(e) => update({ type: e.target.value })}
              className="field"
            >
              <option value="uuid">UUID v4</option>
              <option value="hex">Random Hex</option>
              <option value="base64">Base64 (URL Safe)</option>
              <option value="custom">Alphanumeric</option>
            </select>
            {type === 'uuid' && (
              <p className="hint mt-2">
                A UUID always has 36 characters. The other types let you set a
                length.
              </p>
            )}
          </div>
          <Choices
            legend="How many"
            options={COUNT_OPTIONS}
            value={count}
            onChange={(value) => update({ count: value })}
            className="grid-cols-2 min-[26rem]:grid-cols-4 md:grid-cols-2 xl:grid-cols-4"
          />

          <RecentValues values={recent} noun="token" />
        </div>
      </div>
    </ToolLayout>
  );
}
