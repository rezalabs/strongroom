import React from 'react';
import { useLocation } from 'react-router-dom';
import { TOOLS } from '../constants/dashboard';

const DEGREES_PER_TOOL = 360 / (TOOLS.length + 1);

/**
 * The Strongroom mark with a working dial: it has one position for every
 * tool, and turns to it when the tool opens. public/icon.svg is the same
 * drawing at rest.
 */
export function Mark() {
  const { pathname } = useLocation();
  // Pages that are not a tool give -1, which is the resting position 0.
  const position =
    TOOLS.findIndex((tool) => pathname === `/tools/${tool.id}`) + 1;

  return (
    <svg
      viewBox="0 0 32 32"
      className="size-9 shrink-0"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="6" className="fill-dial" />
      <g
        className="mark-face stroke-dial-line"
        style={{ '--turn': `${position * DEGREES_PER_TOOL}deg` }}
      >
        <circle cx="16" cy="17.5" r="8" />
        <path d="M16 17.5l3.75-3.75" />
        <circle cx="16" cy="17.5" r="1.25" />
      </g>
      <path d="M16 3.5v2.25" className="stroke-accent" />
    </svg>
  );
}
