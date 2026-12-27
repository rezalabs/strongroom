import React, { useEffect, useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Dialog } from './ui/Dialog';
import { TOOLS } from '../constants/dashboard';

function Picker({ onPick, onClose }) {
  const inputId = useId();
  const listId = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  const needle = query.trim().toLowerCase();
  const found = TOOLS.filter((tool) =>
    `${tool.title} ${tool.desc}`.toLowerCase().includes(needle)
  )
    // A tool whose name matches comes before one that only mentions the word.
    .sort(
      (a, b) =>
        Number(b.title.toLowerCase().includes(needle)) -
        Number(a.title.toLowerCase().includes(needle))
    );

  const handleKey = (event) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step && found.length > 0) {
      event.preventDefault();
      setActive((active + step + found.length) % found.length);
    } else if (event.key === 'Enter' && found[active]) {
      event.preventDefault();
      onPick(found[active].id);
    }
  };

  return (
    <Dialog title="Go to a tool" onClose={onClose}>
      <label htmlFor={inputId} className="sr-only">
        Tool name
      </label>
      <input
        id={inputId}
        type="text"
        role="combobox"
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={
          found[active] ? `${listId}-${found[active].id}` : undefined
        }
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={handleKey}
        className="field"
        placeholder="Type part of a name"
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Tools"
        className="mt-3 space-y-1"
      >
        {found.map((tool, index) => (
          <li
            key={tool.id}
            id={`${listId}-${tool.id}`}
            role="option"
            aria-selected={index === active}
            data-ink={tool.id}
            className="switcher-option"
            onPointerMove={() => setActive(index)}
            onClick={() => onPick(tool.id)}
          >
            <tool.icon className="size-5 shrink-0" aria-hidden="true" />
            {tool.title}
          </li>
        ))}
      </ul>
      {found.length === 0 && (
        <p className="text-ink-muted">No tool is called that.</p>
      )}
      <p className="hint mt-4">
        Ctrl or ⌘ with K opens this list. With Enter, it draws a new value in
        the generators and saves a note in Secure Notes. Esc closes.
      </p>
    </Dialog>
  );
}

/** Reaches any tool from any page without the mouse. */
export function QuickSwitcher() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key.toLowerCase() !== 'k') return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      // Another dialog is waiting for an answer.
      if (!open && document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setOpen(!open);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open]);

  const pick = (id) => {
    setOpen(false);
    // After the dialog has handed focus back, so that the new page keeps it.
    setTimeout(() => navigate(`/tools/${id}`));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn-icon max-sm:hidden"
        aria-label="Go to a tool"
        aria-keyshortcuts="Control+K Meta+K"
        title="Go to a tool (Ctrl or ⌘ K)"
      >
        <Search className="size-5" aria-hidden="true" />
      </button>
      {open && <Picker onPick={pick} onClose={() => setOpen(false)} />}
    </>
  );
}
