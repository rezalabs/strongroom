import { useCallback, useState } from 'react';

/** Enough to undo a few hasty presses without building up a list of secrets. */
const LIMIT = 5;

/**
 * Keeps the last few values a generator replaced, in memory only, so one
 * press too many does not lose a value the user wanted.
 * @returns {[string[], (value: string) => void]}
 */
export function useRecentValues() {
  const [values, setValues] = useState([]);
  const remember = useCallback((value) => {
    if (!value) return;
    setValues((current) =>
      current[0] === value ? current : [value, ...current].slice(0, LIMIT)
    );
  }, []);
  return [values, remember];
}
