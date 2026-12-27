import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, screen } from '@testing-library/react';
import { ToastProvider } from '../components/ui/Toast';
import { useClipboard } from './useClipboard';

const wrapper = ({ children }) => <ToastProvider>{children}</ToastProvider>;

function renderClipboardHook() {
  return renderHook(() => useClipboard(), { wrapper });
}

async function copy(clipboard, text, label) {
  await act(async () => {
    await clipboard.result.current(text, label);
  });
}

describe('useClipboard', () => {
  /** @type {import('vitest').MockInstance} */
  let writeText;

  beforeEach(() => {
    writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined);
  });

  it('writes the text to the clipboard and confirms with the default toast', async () => {
    const clipboard = renderClipboardHook();

    await copy(clipboard, 'secret-value');

    expect(writeText).toHaveBeenCalledWith('secret-value');
    expect(screen.getByText('Copied')).toBeInTheDocument();
  });

  it('uses the caller supplied label in the confirmation toast', async () => {
    const clipboard = renderClipboardHook();

    await copy(clipboard, 'secret-value', 'Password copied to clipboard');

    expect(
      screen.getByText('Password copied to clipboard')
    ).toBeInTheDocument();
  });

  it('ignores empty text without touching the clipboard', async () => {
    const clipboard = renderClipboardHook();

    await copy(clipboard, '');

    expect(writeText).not.toHaveBeenCalled();
    expect(screen.queryByText('Copied')).not.toBeInTheDocument();
  });

  it('reports a failure toast with the error styling when the clipboard rejects', async () => {
    writeText.mockRejectedValue(new Error('clipboard blocked'));
    const clipboard = renderClipboardHook();

    await copy(clipboard, 'secret-value');

    const toast = screen.getByText(
      "Couldn't copy. Select the text and copy it by hand."
    );
    expect(toast.parentElement).toHaveClass('bg-danger-wash');
  });

  it('never clears the clipboard after copying', async () => {
    vi.useFakeTimers();
    const clipboard = renderClipboardHook();

    await copy(clipboard, 'secret-value');
    expect(writeText).toHaveBeenCalledTimes(1);

    await act(async () => {
      vi.advanceTimersByTime(60000);
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith('secret-value');
  });
});
