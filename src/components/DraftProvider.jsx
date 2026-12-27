import React, { useState } from 'react';
import { DraftContext, EMPTY_EDITOR } from '../hooks/useHeldDraft';
import { useUnsavedWarning } from '../hooks/useUnsavedWarning';

/**
 * Holds the note being written above the routes, so that a visit to another
 * tool does not throw it away. It lives in memory only and is never stored.
 * Secure Notes shows it again only while the vault is open.
 */
export function DraftProvider({ children }) {
  const editor = useState(EMPTY_EDITOR);
  const [{ draft, isEditing }] = editor;
  // The notes page warns for itself, but it may not be the page on screen.
  useUnsavedWarning(isEditing && Boolean(draft.title || draft.content));
  return (
    <DraftContext.Provider value={editor}>{children}</DraftContext.Provider>
  );
}
