import { useEffect, useRef } from 'react';

/**
 * Runs an action on Ctrl+Enter, or Command+Enter on a Mac, from anywhere on
 * the page. It needs a modifier, so it can never fire while someone types,
 * and it stays quiet while a dialog is open over the page.
 * @param {() => void} action
 */
export function useModEnter(action) {
  const latest = useRef(action);
  latest.current = action;

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
      if (event.defaultPrevented || event.repeat) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);
}
