import { createContext, useContext, useState } from 'react';

export const EMPTY_DRAFT = { id: null, title: '', content: '' };
export const EMPTY_EDITOR = { draft: EMPTY_DRAFT, isEditing: false };

export const DraftContext = createContext(null);

/**
 * The note editor's state. Inside a DraftProvider it outlives the page;
 * without one it is ordinary component state.
 */
export function useHeldDraft() {
  const held = useContext(DraftContext);
  const local = useState(EMPTY_EDITOR);
  return held ?? local;
}
