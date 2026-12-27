import React, { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { LayoutGrid } from 'lucide-react';
import { ToolLink } from './ToolLink';
import { TOOLS } from '../constants/dashboard';

/**
 * Lists every tool so people can switch tools without returning to the
 * dashboard. It is a vertical rail on wide screens and a scrolling strip
 * above the tool on narrow ones.
 */
export function ToolNav() {
  const { pathname } = useLocation();
  const listRef = useRef(null);

  // On the narrow strip the current tool can start out of view. Setting
  // scrollLeft moves only the strip, never the page.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector('[aria-current="page"]');
    if (!current || list.scrollWidth <= list.clientWidth) return;
    const listBox = list.getBoundingClientRect();
    const currentBox = current.getBoundingClientRect();
    list.scrollLeft +=
      currentBox.left - listBox.left - (listBox.width - currentBox.width) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Tools" className="mb-3 lg:mb-0">
      <ul
        ref={listRef}
        className="-mx-4 flex gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:sticky lg:top-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:p-0"
      >
        <li>
          <ToolLink to="/" className="tool-link">
            <span className="ink-chip ink-chip-plain">
              <LayoutGrid className="size-4.5" aria-hidden="true" />
            </span>
            All tools
          </ToolLink>
        </li>
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const to = `/tools/${tool.id}`;
          return (
            <li key={tool.id} data-ink={tool.id}>
              <ToolLink
                to={to}
                className="tool-link"
                aria-current={pathname === to ? 'page' : undefined}
              >
                <span className="ink-chip">
                  <Icon className="size-4.5" aria-hidden="true" />
                </span>
                {tool.title}
              </ToolLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
