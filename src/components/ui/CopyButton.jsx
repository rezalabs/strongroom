import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useClipboard } from '../../hooks/useClipboard';

/** Long enough to notice after looking back from the button to the value. */
const CONFIRM_MS = 1600;

/**
 * Copies a value and shows a check mark on the button itself, next to where
 * the user is looking. The toast from useClipboard announces the same.
 *
 * @param {object} props
 * @param {string} props.text - Value to copy
 * @param {string} props.done - Message once it is copied
 * @param {string} props.className
 * @param {string} [props.title] - Accessible name of an icon-only button
 * @param {string} [props.label] - Accessible name without a tooltip
 * @param {React.ReactNode} [props.children] - Visible text, for a button with words
 */
export function CopyButton({ text, done, className, title, label, children }) {
  const copyToClipboard = useClipboard();
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  // A new value has not been copied yet.
  useEffect(() => setCopied(false), [text]);

  const handleClick = async () => {
    if (!(await copyToClipboard(text, done))) return;
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), CONFIRM_MS);
  };

  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
      title={title}
      aria-label={label}
    >
      <Icon
        key={String(copied)}
        className={`size-5 ${copied ? 'animate-pop' : ''}`}
        strokeWidth={copied ? 3 : 2}
        aria-hidden="true"
      />
      {children}
    </button>
  );
}
