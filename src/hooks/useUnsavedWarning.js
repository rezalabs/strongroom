import { useEffect } from 'react';

/** Browsers show their own warning when a page with unsaved work is closed. */
export function useUnsavedWarning(hasUnsavedWork) {
  useEffect(() => {
    if (!hasUnsavedWork) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasUnsavedWork]);
}
