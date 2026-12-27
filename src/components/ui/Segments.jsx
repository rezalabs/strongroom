import React from 'react';

/**
 * A row of buttons of which one is active, for switching what a tool does.
 *
 * @param {object} props
 * @param {string} props.label - Name of the group
 * @param {{ id: string, label: string }[]} props.options
 * @param {string} props.value
 * @param {(id: string) => void} props.onChange
 */
export function Segments({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="segments">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          aria-pressed={value === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
