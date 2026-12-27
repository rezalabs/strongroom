import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Password input with a control to show what was typed. Any other prop goes
 * to the input.
 *
 * @param {React.InputHTMLAttributes<HTMLInputElement>} props
 */
export function PasswordField({ className = '', ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className={`relative text-ink ${className}`}>
      <input
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        {...inputProps}
        type={visible ? 'text' : 'password'}
        className="field pr-13 font-mono"
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        className="btn-icon absolute top-1/2 right-0.5 -translate-y-1/2 scale-90 focus-visible:-outline-offset-4 focus-visible:outline-focus"
      >
        <Icon className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
