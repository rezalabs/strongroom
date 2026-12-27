import React, { useEffect, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Dialog } from './ui/Dialog';
import { Choices } from './ui/Choices';
import { usePreference } from '../hooks/usePreference';
import { useToast } from '../hooks/useToast';
import { applyDisplay, subscribeToSystemDisplay } from '../lib/display';
import { resetPreferences } from '../lib/preferences';

const THEMES = [
  { value: 'system', label: 'Match device' },
  { value: 'day', label: 'Day' },
  { value: 'night', label: 'Night' },
];

const MOTIONS = [
  { value: 'system', label: 'Match device' },
  { value: 'full', label: 'Moving' },
  { value: 'calm', label: 'Calm' },
];

/** Header button that opens the display settings, which it also applies. */
export function DisplaySettings() {
  const [display, update] = usePreference('display');
  const [open, setOpen] = useState(false);
  const showToast = useToast();

  useEffect(() => {
    applyDisplay(display);
    return subscribeToSystemDisplay(() => applyDisplay(display));
  }, [display]);

  return (
    <>
      <button
        type="button"
        className="btn-icon text-ink"
        aria-label="Display settings"
        title="Display settings"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal className="size-5" aria-hidden="true" />
      </button>

      {open && (
        <Dialog title="Display settings" onClose={() => setOpen(false)}>
          <div className="space-y-5">
            <Choices
              legend="Theme"
              options={THEMES}
              value={display.theme}
              onChange={(theme) => update({ theme })}
              className="sm:grid-cols-3"
            />
            <Choices
              legend="Motion"
              options={MOTIONS}
              value={display.motion}
              onChange={(motion) => update({ motion })}
              className="sm:grid-cols-3"
            />
            <p className="hint">
              Your display and generator settings are remembered in this
              browser. Passwords, tokens and text never are.
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  resetPreferences();
                  showToast('Settings are back to their defaults');
                }}
              >
                Reset settings
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
