import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isCalm } from '../lib/display';
import { startRouteTransition } from '../lib/routeTransition';

/** Matches the .plate-frame rule in src/index.css. */
const PLATE_NAME = 'plate';

/**
 * Link to a tool page. Where the browser supports it, the plate of the page
 * being left turns into the plate of the next one. A `.box-door` inside the
 * link stands in for the plate on the home page.
 *
 * @param {{ to: string, className: string, children: React.ReactNode, 'aria-current'?: 'page' }} props
 */
export function ToolLink({ to, className, children, ...rest }) {
  const navigate = useNavigate();

  const handleClick = (event) => {
    const opensElsewhere =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (opensElsewhere || rest['aria-current'] || isCalm()) return;

    const door = event.currentTarget.querySelector('.box-door');
    if (door) door.style.viewTransitionName = PLATE_NAME;
    if (startRouteTransition(() => navigate(to))) event.preventDefault();
  };

  return (
    <Link to={to} className={className} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}
