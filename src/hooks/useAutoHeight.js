import { useLayoutEffect, useRef } from 'react';

/**
 * Makes a textarea exactly as tall as its text, so a long value is shown
 * whole instead of being cut off or scrolled.
 * @param {string} value
 */
export function useAutoHeight(value) {
  const ref = useRef(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const fit = () => {
      element.style.height = 'auto';
      const borders = element.offsetHeight - element.clientHeight;
      element.style.height = `${element.scrollHeight + borders}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [value]);

  return ref;
}
