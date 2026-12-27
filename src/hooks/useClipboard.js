import { useCallback } from 'react';
import { useToast } from './useToast';

/**
 * Hook that copies text to the clipboard and reports the outcome with a toast.
 * It intentionally does not clear the clipboard afterwards: a delayed write
 * cannot verify what the clipboard currently holds, so it could destroy
 * unrelated content the user copied elsewhere.
 *
 * @returns {(text: string, label?: string) => Promise<boolean>} Resolves to whether the text was copied
 */
export function useClipboard() {
  const showToast = useToast();

  return useCallback(
    async (text, label = 'Copied') => {
      if (!text) return false;
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
        return true;
      } catch {
        showToast(
          "Couldn't copy. Select the text and copy it by hand.",
          'error'
        );
        return false;
      }
    },
    [showToast]
  );
}
