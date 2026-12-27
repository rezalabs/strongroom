import React, { useState, useCallback, useEffect, useRef } from 'react';
import { X, CheckCircle, AlertCircle } from 'lucide-react';
import { ToastContext } from '../../contexts/ToastContext';

const TOAST_DURATION_MS = 3000;

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const dismissTimer = useRef(null);

  const clearDismissTimer = useCallback(() => {
    if (dismissTimer.current !== null) {
      clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
    }
  }, []);

  const startDismissTimer = useCallback(() => {
    clearDismissTimer();
    dismissTimer.current = setTimeout(() => {
      dismissTimer.current = null;
      setToast(null);
    }, TOAST_DURATION_MS);
  }, [clearDismissTimer]);

  const showToast = useCallback(
    (message, type = 'success') => {
      setToast((current) => ({
        message,
        type,
        id: (current?.id ?? 0) + 1,
      }));
      startDismissTimer();
    },
    [startDismissTimer]
  );

  const handleDismiss = useCallback(() => {
    clearDismissTimer();
    setToast(null);
  }, [clearDismissTimer]);

  // A pending timer must not outlive the provider and call setState on an
  // unmounted tree.
  useEffect(() => clearDismissTimer, [clearDismissTimer]);

  const isError = toast?.type === 'error';
  const Icon = isError ? AlertCircle : CheckCircle;

  const card = toast && (
    <div
      key={toast.id}
      onMouseEnter={clearDismissTimer}
      onMouseLeave={startDismissTimer}
      onFocus={clearDismissTimer}
      onBlur={startDismissTimer}
      className={`animate-arrive pointer-events-auto flex w-full items-center gap-3 rounded-plate border-2 py-1.5 pr-1.5 pl-4 sm:w-[24rem] ${
        isError ? 'border-danger bg-danger-wash' : 'border-success bg-surface'
      }`}
    >
      <Icon
        className={`animate-pop size-6 shrink-0 ${isError ? 'text-danger' : 'text-success'}`}
        aria-hidden="true"
      />
      <span className="flex-1 py-1 font-semibold">{toast.message}</span>
      <button onClick={handleDismiss} className="btn-icon" aria-label="Dismiss">
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  );

  // Both live regions stay in the page, because screen readers announce only
  // changes inside a region they already know.
  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:inset-x-6 sm:bottom-6">
        <div role="status" aria-live="polite" className="contents">
          {!isError && card}
        </div>
        <div role="alert" aria-live="assertive" className="contents">
          {isError && card}
        </div>
      </div>
    </ToastContext.Provider>
  );
}
