import { useCallback, useSyncExternalStore } from 'react';
import {
  getPreference,
  subscribeToPreferences,
  updatePreference,
} from '../lib/preferences';

/**
 * Reads one section of the saved preferences and changes part of it.
 * @param {string} section
 * @returns {[any, (changes: Record<string, any>) => void]}
 */
export function usePreference(section) {
  const value = useSyncExternalStore(subscribeToPreferences, () =>
    getPreference(section)
  );
  const update = useCallback(
    (changes) => updatePreference(section, changes),
    [section]
  );
  return [value, update];
}
