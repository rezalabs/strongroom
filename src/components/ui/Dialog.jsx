import React, { useEffect, useId, useRef } from 'react';

/**
 * Modal built on the native dialog element, which supplies the focus trap,
 * the Escape key, and an inert page behind it. It opens when it is rendered.
 * The first control in `children` receives focus, so put the safest one first.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {() => void} props.onClose - Called for Escape and a click outside
 * @param {React.ReactNode} props.children
 */
export function Dialog({ title, onClose, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = /** @type {HTMLElement} */ (document.activeElement);
    dialog.showModal();
    return () => {
      dialog.close();
      // The control that opened it can be gone, such as a deleted note's.
      const target = opener?.isConnected
        ? opener
        : document.getElementById('main');
      target?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target !== dialogRef.current) return;
        // The padding belongs to the dialog too; only the backdrop closes it.
        const box = dialogRef.current.getBoundingClientRect();
        const outside =
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom;
        if (outside) onClose();
      }}
    >
      <h2 id={titleId} className="heading mb-3 text-title">
        {title}
      </h2>
      {children}
    </dialog>
  );
}
