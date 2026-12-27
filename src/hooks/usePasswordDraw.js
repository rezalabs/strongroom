import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePreference } from './usePreference';
import { buildPassword, characterSets, passwordBits } from '../lib/password';

/**
 * A password drawn to the saved generator settings, and drawn again whenever
 * they change. The home page and the Password Generator share it, so both
 * always follow the same settings.
 */
export function usePasswordDraw() {
  const [settings, update] = usePreference('password');
  const [password, setPassword] = useState('');

  const sets = useMemo(() => characterSets(settings), [settings]);
  const draw = useCallback(
    () => setPassword(buildPassword(sets, settings.length)),
    [sets, settings.length]
  );

  useEffect(() => {
    draw();
  }, [draw]);

  return {
    settings,
    update,
    password,
    draw,
    bits: passwordBits(sets, settings.length),
    hasSets: sets.length > 0,
  };
}
