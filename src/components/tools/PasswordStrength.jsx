import React, { useState, useId } from 'react';
import { AlertCircle, Check, Lightbulb } from 'lucide-react';
import { ToolLayout } from '../ToolLayout';
import { Callout } from '../ui/Callout';
import { PasswordField } from '../ui/PasswordField';
import { describeGuessTime } from '../../lib/format';
import { analyzePassword, gaugePosition } from '../../lib/passwordStrength';

const METER_SEGMENTS = 4;

/** Color of the gauge for each score from 0 (very weak) to 3 (strong). */
const STRENGTH_FILLS = [
  'stroke-meter-1',
  'stroke-meter-2',
  'stroke-meter-3',
  'stroke-meter-4',
];

/** Verdict text color for each score; every value meets 3:1 at this size. */
const STRENGTH_TEXT_COLORS = [
  'text-meter-1',
  'text-meter-2',
  'text-meter-3',
  'text-meter-4',
];

/*
 * The gauge is a half circle around (120, 120) in a 240 by 132 drawing, cut
 * into one arc per verdict with a small gap between them.
 */
const GAUGE_CENTER = 120;
const GAUGE_RADIUS = 104;
const GAUGE_GAP_DEGREES = 3;

function arcPath(index) {
  const sweep = 180 / METER_SEGMENTS;
  const point = (degrees) => {
    const radians = ((degrees - 180) * Math.PI) / 180;
    const x = GAUGE_CENTER + GAUGE_RADIUS * Math.cos(radians);
    const y = GAUGE_CENTER + GAUGE_RADIUS * Math.sin(radians);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  };
  const start = index * sweep + GAUGE_GAP_DEGREES / 2;
  const end = (index + 1) * sweep - GAUGE_GAP_DEGREES / 2;
  return `M${point(start)}A${GAUGE_RADIUS} ${GAUGE_RADIUS} 0 0 1 ${point(end)}`;
}

/** @param {{ score: number, bits: number }} props - Score -1 leaves the gauge at rest */
function Gauge({ score, bits }) {
  // The needle hangs straight up at half way, so a half turn covers the scale.
  const turn = gaugePosition(bits) * 180 - 90;
  return (
    <svg viewBox="0 0 240 132" className="w-full max-w-60" aria-hidden="true">
      {Array.from({ length: METER_SEGMENTS }, (_, index) => {
        const filled = index <= score;
        return (
          <path
            key={index}
            d={arcPath(index)}
            data-filled={filled || undefined}
            className={`gauge-segment ${filled ? STRENGTH_FILLS[score] : ''}`}
          />
        );
      })}
      <g className="gauge-needle" style={{ '--turn': `${turn}deg` }}>
        <line x1="120" y1="112" x2="120" y2="44" />
        <circle cx="120" cy="120" r="10" />
      </g>
    </svg>
  );
}

export function PasswordStrength() {
  const passwordId = useId();
  const [password, setPassword] = useState('');

  const analysis = analyzePassword(password);

  const metrics = [
    {
      label: 'Length',
      value: password.length,
      check: password.length >= 12,
    },
    {
      label: 'Uppercase',
      value: analysis.classes.uppercase ? 'Yes' : 'No',
      check: analysis.classes.uppercase,
    },
    {
      label: 'Lowercase',
      value: analysis.classes.lowercase ? 'Yes' : 'No',
      check: analysis.classes.lowercase,
    },
    {
      label: 'Numbers',
      value: analysis.classes.numbers ? 'Yes' : 'No',
      check: analysis.classes.numbers,
    },
    {
      label: 'Symbols',
      value: analysis.classes.symbols ? 'Yes' : 'No',
      check: analysis.classes.symbols,
    },
  ];

  return (
    <ToolLayout
      title="Password Strength"
      description="Estimate password strength with common-password and pattern detection."
      canonical="/tools/password-strength"
      stage={
        <>
          <label htmlFor={passwordId} className="label mb-2">
            Password
          </label>
          <PasswordField
            id={passwordId}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Type a password to test"
          />
        </>
      }
    >
      <div className="panel space-y-6 p-5 sm:p-8">
        <div className="flex flex-col items-center gap-x-8 gap-y-4 sm:flex-row">
          <div
            className="flex w-full max-w-60 shrink-0 justify-center"
            role="progressbar"
            aria-label="Estimated password strength"
            aria-valuemin={0}
            aria-valuemax={METER_SEGMENTS}
            aria-valuenow={password ? analysis.score + 1 : 0}
            aria-valuetext={password ? analysis.label : 'Nothing typed yet'}
          >
            <Gauge
              score={password ? analysis.score : -1}
              bits={analysis.bits}
            />
          </div>

          {password ? (
            <div className="text-center sm:text-left">
              <p
                className={`heading text-4xl sm:text-5xl ${STRENGTH_TEXT_COLORS[analysis.score]}`}
              >
                {analysis.label}
              </p>
              <p className="mt-2">
                <span className="font-semibold tabular-nums">
                  {Math.round(analysis.bits)} bits
                </span>
                , or {describeGuessTime(analysis.bits)} of guessing at 10
                billion tries a second.
              </p>
              {analysis.passphraseWords && (
                <p className="mt-1 text-sm text-ink-muted">
                  Counted as {analysis.passphraseWords} words from the EFF short
                  wordlist.
                </p>
              )}
            </div>
          ) : (
            <p className="max-w-xs text-center text-ink-muted sm:text-left">
              The needle moves as you type. What you type stays in this tab and
              is not saved.
            </p>
          )}
        </div>

        {password && (
          <>
            {analysis.warning && (
              <Callout tone="danger" icon={AlertCircle}>
                {analysis.warning}
              </Callout>
            )}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {metrics.map((metric) => (
                <div
                  key={metric.label}
                  className={`rounded-control px-3.5 py-2.5 transition-colors duration-(--quick) ${
                    metric.check ? 'bg-success-wash' : 'bg-sunken'
                  }`}
                >
                  <div className="text-sm text-ink-muted">{metric.label}</div>
                  <div
                    className={`mt-0.5 flex items-center gap-1 text-lg font-semibold tabular-nums ${
                      metric.check ? 'text-success' : 'text-ink'
                    }`}
                  >
                    {metric.value}
                    {metric.check && (
                      <Check
                        className="animate-pop size-5"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </div>
              ))}
            </div>

            {analysis.suggestions.length > 0 && (
              <div>
                <h2 className="label mb-2">What to do about it</h2>
                <ul className="space-y-2">
                  {analysis.suggestions.map((suggestion) => (
                    <li key={suggestion} className="flex items-start gap-2.5">
                      <Lightbulb
                        className="mt-0.5 size-5 shrink-0 text-ink-text"
                        aria-hidden="true"
                      />
                      <span>{suggestion}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="hint">
              Estimate based on length, character variety, common-password
              lists, and predictable patterns. It reads characters, so it can
              overrate word-based phrases. A recognized phrase from the EFF
              short wordlist is estimated by its words instead. It is not a
              guarantee.
            </p>
          </>
        )}
      </div>
    </ToolLayout>
  );
}
