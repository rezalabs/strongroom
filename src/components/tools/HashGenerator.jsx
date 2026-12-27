import React, { useState, useEffect, useId } from 'react';
import { AlertCircle, CheckCircle, FileUp, XCircle } from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { Callout } from '../ui/Callout';
import { Choices } from '../ui/Choices';
import { CopyButton } from '../ui/CopyButton';
import { GroupedValue } from '../ui/GroupedValue';
import { Segments } from '../ui/Segments';
import { compareChecksum } from '../../lib/checksum';
import { chunkValue } from '../../lib/chunkValue';
import { CryptoUtils } from '../../lib/crypto';
import { readFileAsBuffer } from '../../lib/files';
import { formatBytes } from '../../lib/format';

const ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512'];

const SOURCES = [
  { id: 'text', label: 'Text' },
  { id: 'file', label: 'File' },
];

/**
 * Web Crypto hashes a whole buffer and has no way to feed it in pieces, so
 * the file has to fit in memory. This much is safe on a phone.
 */
const MAX_FILE_BYTES = 512 * 1024 * 1024;

const NO_HASHES = { hex: '', b64: '' };

/**
 * @param {string} algorithm
 * @param {BufferSource} data
 */
async function digest(algorithm, data) {
  const hashBuffer = await window.crypto.subtle.digest(algorithm, data);
  const hex = Array.from(new Uint8Array(hashBuffer), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  return { hex, b64: CryptoUtils.bufferToBase64(hashBuffer) };
}

/** Accepts one file by choosing or dropping it. */
function FileDrop({ file, onFile }) {
  const [over, setOver] = useState(false);
  return (
    <label
      className="drop-target cursor-pointer"
      data-over={over || undefined}
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        onFile(event.dataTransfer.files[0]);
      }}
    >
      <FileUp className="size-8" strokeWidth={1.75} aria-hidden="true" />
      {file ? (
        <span className="max-w-full">
          <span className="block text-lg font-semibold break-all">
            {file.name}
          </span>
          <span className="block">
            {formatBytes(file.size)}. Choose or drop another to replace it.
          </span>
        </span>
      ) : (
        <span>
          <span className="block text-lg font-semibold">
            Choose a file, or drop one here
          </span>
          <span className="block">
            It is read in this tab and not uploaded.
          </span>
        </span>
      )}
      <input
        type="file"
        className="sr-only"
        onChange={(event) => {
          onFile(event.target.files[0]);
          // Choosing the same file again after it changed has to count.
          event.target.value = '';
        }}
      />
    </label>
  );
}

function ChecksumVerdict({ result, algorithm, onSwitch }) {
  if (result.status === 'match') {
    return (
      <Callout tone="success" icon={CheckCircle}>
        Match. This is exactly what the checksum describes.
      </Callout>
    );
  }
  if (result.status === 'other-algorithm') {
    return (
      <Callout tone="warning" icon={AlertCircle}>
        That checksum has the length of {result.algorithm}, not {algorithm}.{' '}
        <button
          type="button"
          className="text-link"
          onClick={() => onSwitch(result.algorithm)}
        >
          Compare with {result.algorithm}
        </button>
      </Callout>
    );
  }
  return (
    <Callout tone="danger" icon={XCircle}>
      No match. Check that you pasted the whole checksum. If you did, do not
      trust this copy.
    </Callout>
  );
}

export function HashGenerator() {
  const inputId = useId();
  const expectedId = useId();
  const [source, setSource] = useState('text');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [algo, setAlgo] = useState('SHA-256');
  const [hashes, setHashes] = useState(NO_HASHES);
  const [expected, setExpected] = useState('');
  const [error, setError] = useState('');

  const hasInput = source === 'text' ? text !== '' : file !== null;

  useEffect(() => {
    let cancelled = false;

    const generate = async () => {
      if (!hasInput) {
        setHashes(NO_HASHES);
        setError('');
        return;
      }
      if (source === 'file') {
        // A file can take seconds. Its name must never stand above the hash
        // of the file before it.
        setHashes(NO_HASHES);
        setError('');
        if (file.size > MAX_FILE_BYTES) {
          setError(
            `This file is ${formatBytes(file.size)}. The limit is ${formatBytes(MAX_FILE_BYTES)}, because the browser has to hold all of it in memory.`
          );
          return;
        }
      }

      let data;
      try {
        data =
          source === 'text'
            ? new TextEncoder().encode(text)
            : await readFileAsBuffer(file);
      } catch {
        if (cancelled) return;
        setError(
          "Couldn't read that file. It may have moved or still be downloading. Choose it again."
        );
        return;
      }

      try {
        if (cancelled) return;
        const result = await digest(algo, data);
        if (cancelled) return;
        setHashes(result);
        setError('');
      } catch {
        if (cancelled) return;
        setHashes(NO_HASHES);
        setError("Couldn't make the hash. Reload the page and try again.");
      }
    };
    generate();

    // A digest that settles after the input changed must not replace the
    // result for the current input.
    return () => {
      cancelled = true;
    };
  }, [source, text, file, hasInput, algo]);

  const comparison = hashes.hex
    ? compareChecksum(expected, hashes, algo)
    : null;

  return (
    <ToolLayout
      title="Hash Generator"
      description="Generate SHA-256, SHA-384, and SHA-512 hashes of text and files in your browser."
      canonical="/tools/hash-generator"
      digest={hashes.hex || undefined}
      stage={
        <div className="space-y-4">
          <Segments
            label="What to hash"
            options={SOURCES}
            value={source}
            onChange={setSource}
          />
          {source === 'text' ? (
            <div>
              <label htmlFor={inputId} className="sr-only">
                Text to hash
              </label>
              <textarea
                id={inputId}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="field block min-h-44 resize-y"
                placeholder="Type or paste text to hash"
              />
            </div>
          ) : (
            <FileDrop
              file={file}
              onFile={(chosen) => {
                // Cancelling the file picker reports no file.
                if (chosen) setFile(chosen);
              }}
            />
          )}
        </div>
      }
    >
      <div className="panel space-y-6 p-5 sm:p-8">
        <Choices
          legend="Algorithm"
          options={ALGORITHMS.map((name) => ({ value: name, label: name }))}
          value={algo}
          onChange={setAlgo}
          className="min-[26rem]:grid-cols-3"
        />

        {!hasInput && (
          <p className="text-ink-muted">
            Add {source === 'text' ? 'some text' : 'a file'} and its hash
            appears here. The engraving above is drawn from the hash, so it
            changes when a single character does.
          </p>
        )}

        {error && (
          <Callout tone="danger" icon={AlertCircle}>
            {error}
          </Callout>
        )}

        {hasInput && !hashes.hex && !error && (
          <p className="flex items-center gap-3 font-semibold">
            <span className="wheel" aria-hidden="true" />
            Working out the hash
          </p>
        )}

        {hashes.hex && (
          <>
            <div className="space-y-4">
              {[
                { label: 'Hex', val: hashes.hex, groupSize: 8 },
                { label: 'Base64', val: hashes.b64, groupSize: 4 },
              ].map((item) => (
                <div key={item.label}>
                  <div className="label mb-1.5">{item.label}</div>
                  <div className="flex items-start gap-2">
                    <div className="result min-w-0 flex-1 px-3.5 py-2.5 leading-relaxed">
                      <GroupedValue
                        groups={chunkValue(item.val, item.groupSize)}
                        className="font-normal"
                      />
                    </div>
                    <CopyButton
                      text={item.val}
                      done={`${item.label} hash copied`}
                      label={`Copy ${item.label}`}
                      className="btn-icon btn-icon-framed"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div>
              <label htmlFor={expectedId} className="label mb-1.5">
                Compare with a published checksum
              </label>
              <input
                id={expectedId}
                type="text"
                value={expected}
                onChange={(e) => setExpected(e.target.value)}
                className="field font-mono"
                placeholder="Paste the checksum"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
              />
              <div aria-live="polite" className="mt-3 empty:hidden">
                {comparison && (
                  <ChecksumVerdict
                    key={comparison.status}
                    result={comparison}
                    algorithm={algo}
                    onSwitch={setAlgo}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </ToolLayout>
  );
}
