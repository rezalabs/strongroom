import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { ToastProvider } from './Toast';
import { useToast } from '../../hooks/useToast';

const AUTO_DISMISS_MS = 3000;

function ToastTrigger({ message, type }) {
  const showToast = useToast();
  return (
    <button onClick={() => showToast(message, type)} data-testid="trigger">
      Show Toast
    </button>
  );
}

function renderWithToast(message, type) {
  return render(
    <ToastProvider>
      <ToastTrigger message={message} type={type} />
    </ToastProvider>
  );
}

function triggerToast() {
  fireEvent.click(screen.getByTestId('trigger'));
}

function DualToastTrigger() {
  const showToast = useToast();
  return (
    <>
      <button
        onClick={() => showToast('Older message')}
        data-testid="trigger-older"
      >
        Show older toast
      </button>
      <button
        onClick={() => showToast('Newer message')}
        data-testid="trigger-newer"
      >
        Show newer toast
      </button>
    </>
  );
}

describe('ToastProvider', () => {
  it('renders its children without showing a toast', () => {
    render(
      <ToastProvider>
        <div data-testid="child-one">Child 1</div>
        <div data-testid="child-two">Child 2</div>
      </ToastProvider>
    );

    expect(screen.getByText('Child 1')).toBeInTheDocument();
    expect(screen.getByText('Child 2')).toBeInTheDocument();
    expect(screen.queryByLabelText('Dismiss')).not.toBeInTheDocument();
  });

  it('shows the requested message when a toast is triggered', () => {
    renderWithToast('Operation successful');

    expect(screen.queryByText('Operation successful')).not.toBeInTheDocument();

    triggerToast();

    expect(screen.getByText('Operation successful')).toBeInTheDocument();
  });

  it('renders a success toast on the surface background', () => {
    renderWithToast('Saved', 'success');

    triggerToast();

    const message = screen.getByText('Saved');
    expect(message.parentElement).toHaveClass('bg-surface');
    expect(message.parentElement).not.toHaveClass('bg-danger-wash');
  });

  it('renders an error toast on the danger background', () => {
    renderWithToast('Error occurred', 'error');

    triggerToast();

    const message = screen.getByText('Error occurred');
    expect(message.parentElement).toHaveClass('bg-danger-wash');
    expect(message.parentElement).not.toHaveClass('bg-surface');
  });

  it('announces a success toast as a polite status region', () => {
    renderWithToast('Saved');

    triggerToast();

    const region = screen.getByRole('status');
    expect(region).toHaveTextContent('Saved');
    expect(region).toHaveAttribute('aria-live', 'polite');
  });

  it('announces an error toast as an assertive alert', () => {
    renderWithToast('Error occurred', 'error');

    triggerToast();

    const region = screen.getByRole('alert');
    expect(region).toHaveTextContent('Error occurred');
    expect(region).toHaveAttribute('aria-live', 'assertive');
  });

  it('removes the toast when the dismiss button is clicked', () => {
    renderWithToast('Dismiss me');
    triggerToast();

    fireEvent.click(screen.getByLabelText('Dismiss'));

    expect(screen.queryByText('Dismiss me')).not.toBeInTheDocument();
  });

  it('removes the toast automatically after 3000ms', () => {
    vi.useFakeTimers();
    renderWithToast('Scheduled');
    triggerToast();

    act(() => {
      vi.advanceTimersByTime(AUTO_DISMISS_MS - 1);
    });
    expect(screen.getByText('Scheduled')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Scheduled')).not.toBeInTheDocument();
  });

  it('replaces the visible toast when a second toast is triggered', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <DualToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByTestId('trigger-older'));
    expect(screen.getByText('Older message')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    fireEvent.click(screen.getByTestId('trigger-newer'));

    expect(screen.queryByText('Older message')).not.toBeInTheDocument();
    expect(screen.getByText('Newer message')).toBeInTheDocument();
  });

  it('keeps a newer toast alive when the older toast timer fires', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <DualToastTrigger />
      </ToastProvider>
    );

    fireEvent.click(screen.getByTestId('trigger-older'));
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    fireEvent.click(screen.getByTestId('trigger-newer'));

    act(() => {
      vi.advanceTimersByTime(AUTO_DISMISS_MS - 2000);
    });
    expect(screen.getByText('Newer message')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.queryByText('Newer message')).not.toBeInTheDocument();
  });

  it('clears the pending auto-dismiss timer when it unmounts', () => {
    vi.useFakeTimers();
    const clearTimeout = vi.spyOn(globalThis, 'clearTimeout');
    const { unmount } = renderWithToast('Scheduled');
    triggerToast();
    expect(clearTimeout).not.toHaveBeenCalled();

    unmount();

    expect(clearTimeout).toHaveBeenCalled();
  });

  it('clears the pending auto-dismiss timer when the toast is dismissed', () => {
    vi.useFakeTimers();
    const clearTimeout = vi.spyOn(globalThis, 'clearTimeout');
    renderWithToast('Dismiss me');
    triggerToast();

    fireEvent.click(screen.getByLabelText('Dismiss'));

    expect(clearTimeout).toHaveBeenCalled();
  });

  it('throws when useToast is called outside a ToastProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    function BareConsumer() {
      useToast();
      return null;
    }

    expect(() => renderToString(<BareConsumer />)).toThrow(
      'useToast must be used within a ToastProvider'
    );
  });

  it('waits while the pointer rests on it', () => {
    vi.useFakeTimers();
    renderWithToast('Take your time');
    triggerToast();
    const card = screen.getByText('Take your time').parentElement;

    fireEvent.mouseEnter(card);
    act(() => {
      vi.advanceTimersByTime(AUTO_DISMISS_MS * 2);
    });
    expect(screen.getByText('Take your time')).toBeInTheDocument();

    fireEvent.mouseLeave(card);
    act(() => {
      vi.advanceTimersByTime(AUTO_DISMISS_MS);
    });
    expect(screen.queryByText('Take your time')).not.toBeInTheDocument();
  });
});
