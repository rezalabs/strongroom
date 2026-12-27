import React, { useId, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

/*
 * Geometry in units of the 240 by 252 drawing: the face sits below a brass
 * index, as it does in the mark.
 */
const CENTER_X = 120;
const CENTER_Y = 138;
const FACE_RADIUS = 112;
const HUB_RADIUS = 54;
const TICK_OUTER = 105;
const TICK_INNER = 95;
const TICK_INNER_MAJOR = 90;
const LABEL_RADIUS = 72;

/**
 * Degrees between two settings. A short scale spreads out until a notch is 30
 * degrees; a long one stays at 6, wide enough to stop on by hand, and takes
 * more than one turn, as a combination lock does.
 */
const MIN_NOTCH = 6;
const MAX_NOTCH = 30;
const SPREAD = 300;

/** Marks this far from the index are drawn, which leaves a gap at the back. */
const VISIBLE_ARC = 165;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * The number in the hub, which can be typed over. It applies on Enter or on
 * leaving the field, so that typing "20" never passes through a length of 2.
 */
function ExactValue({ label, value, min, max, onChange }) {
  const [typed, setTyped] = useState(/** @type {string | null} */ (null));

  const commit = () => {
    if (typed) {
      const next = clamp(Number(typed), min, max);
      if (next !== value) onChange(next);
    }
    setTyped(null);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      className="dial-value"
      value={typed ?? value}
      onPointerDown={(event) => event.stopPropagation()}
      onFocus={(event) => event.target.select()}
      onChange={(event) =>
        setTyped(event.target.value.replace(/\D/g, '').slice(0, 3))
      }
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
        if (event.key === 'Escape') setTyped(null);
      }}
    />
  );
}

/**
 * The dial of the mark as a control for a whole number. Underneath is a
 * native range input, which supplies the keyboard behavior, the form
 * semantics, and the screen reader support; the drawing adds turning by hand.
 *
 * @param {object} props
 * @param {string} props.label - Visible name of the setting
 * @param {string} props.unit - What the number counts, shown under it
 * @param {number} props.value
 * @param {number} props.min
 * @param {number} props.max
 * @param {number} props.major - Settings divisible by this get a number
 * @param {(value: number) => void} props.onChange
 * @param {number} [props.spins] - Counts the values drawn; the face makes one turn each time it rises
 */
export function Dial({
  label,
  unit,
  value,
  min,
  max,
  major,
  onChange,
  spins = 0,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const grip = useRef(null);
  const [turn, setTurn] = useState(null);

  const notch = clamp(SPREAD / (max - min), MIN_NOTCH, MAX_NOTCH);
  const angle = turn ?? value * notch;

  const reach = Math.floor(VISIBLE_ARC / notch);
  const first = Math.max(min, value - reach);
  const last = Math.min(max, value + reach);
  const marks = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  const angleOf = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const scale = box.width / (CENTER_X * 2);
    const x = event.clientX - box.left - CENTER_X * scale;
    const y = event.clientY - box.top - CENTER_Y * scale;
    return (Math.atan2(y, x) * 180) / Math.PI;
  };

  const handlePointerDown = (event) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    grip.current = { pointer: angleOf(event), turn: value * notch, value };
    setTurn(value * notch);
    // The arrow keys take over from where the hand left off.
    inputRef.current.focus({ preventScroll: true });
    event.preventDefault();
  };

  const handlePointerMove = (event) => {
    const held = grip.current;
    if (!held) return;
    const pointer = angleOf(event);
    // The angle jumps by 360 where atan2 wraps around; the short way is meant.
    const moved = ((pointer - held.pointer + 540) % 360) - 180;
    held.pointer = pointer;
    held.turn = clamp(held.turn + moved, min * notch, max * notch);
    setTurn(held.turn);
    const next = Math.round(held.turn / notch);
    if (next !== held.value) {
      held.value = next;
      onChange(next);
    }
  };

  const release = () => {
    grip.current = null;
    setTurn(null);
  };

  const step = (difference) => {
    const next = clamp(value + difference, min, max);
    if (next !== value) onChange(next);
  };

  return (
    <div className="dial" data-turning={turn === null ? undefined : ''}>
      <div
        className="dial-body"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <svg viewBox="0 0 240 252" aria-hidden="true">
          <line
            className="dial-index"
            x1={CENTER_X}
            y1="6"
            x2={CENTER_X}
            y2="16"
          />
          <circle
            className="dial-plate"
            cx={CENTER_X}
            cy={CENTER_Y}
            r={FACE_RADIUS}
          />
          <g key={spins} className={spins > 0 ? 'dial-spin' : undefined}>
            <g className="dial-face" style={{ '--turn': `${angle}deg` }}>
              {/* Marks run counterclockwise, so turning right raises the value. */}
              {marks.map((mark) => {
                const isMajor = mark % major === 0;
                const inner = isMajor ? TICK_INNER_MAJOR : TICK_INNER;
                return (
                  <g
                    key={mark}
                    transform={`rotate(${-mark * notch} ${CENTER_X} ${CENTER_Y})`}
                  >
                    <line
                      data-major={isMajor || undefined}
                      x1={CENTER_X}
                      y1={CENTER_Y - TICK_OUTER}
                      x2={CENTER_X}
                      y2={CENTER_Y - inner}
                    />
                    {/* The hub already shows the current setting. */}
                    {isMajor && mark !== value && (
                      <text x={CENTER_X} y={CENTER_Y - LABEL_RADIUS}>
                        {mark}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </g>
          <circle
            className="dial-hub"
            cx={CENTER_X}
            cy={CENTER_Y}
            r={HUB_RADIUS}
          />
        </svg>
        <div className="dial-readout">
          <ExactValue
            label={`${label}, exact number`}
            value={value}
            min={min}
            max={max}
            onChange={onChange}
          />
          <span className="dial-caption" aria-hidden="true">
            {unit}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          className="btn-icon btn-icon-framed"
          aria-label={`${label}: one less`}
          aria-disabled={value === min}
          onClick={() => step(-1)}
        >
          <Minus className="size-5" aria-hidden="true" />
        </button>
        <label htmlFor={inputId} className="label min-w-24 text-center">
          {label}
        </label>
        <button
          type="button"
          className="btn-icon btn-icon-framed"
          aria-label={`${label}: one more`}
          aria-disabled={value === max}
          onClick={() => step(1)}
        >
          <Plus className="size-5" aria-hidden="true" />
        </button>
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="range"
        className="sr-only"
        min={min}
        max={max}
        value={value}
        aria-valuetext={`${value} ${unit}`}
        onChange={(event) => onChange(parseInt(event.target.value))}
      />
    </div>
  );
}
