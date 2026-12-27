import React, { useId } from 'react';

/**
 * A titled set of radio rows.
 *
 * @param {object} props
 * @param {string} props.legend
 * @param {{ value: any, label: React.ReactNode }[]} props.options
 * @param {any} props.value
 * @param {(value: any) => void} props.onChange
 * @param {string} props.className - Grid columns
 */
export function Choices({ legend, options, value, onChange, className }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="label mb-2">{legend}</legend>
      <div className={`grid gap-2 ${className}`}>
        {options.map((option) => (
          <label key={option.value} className="choice">
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * One row that is on or off.
 *
 * @param {object} props
 * @param {boolean} props.checked
 * @param {(checked: boolean) => void} props.onChange
 * @param {React.ReactNode} props.children - Label
 */
export function Latch({ checked, onChange, children }) {
  return (
    <label className="choice">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}
