import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { Github, WifiOff } from 'lucide-react';
import { DisplaySettings } from './DisplaySettings';
import { Mark } from './Mark';
import { QuickSwitcher } from './QuickSwitcher';
import { useOnline } from '../hooks/useOnline';
import { settleRouteTransition } from '../lib/routeTransition';

/**
 * Does for a client-side navigation what the browser does for a page load:
 * start at the top, move focus to the new content, and say what it is.
 * @param {React.RefObject<HTMLElement>} mainRef
 * @returns {string} Title of the page just opened, for a live region
 */
function useArrival(mainRef) {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef(pathname);
  const [announcement, setAnnouncement] = useState('');

  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    // Going back restores the old scroll position; the browser handles that.
    if (navigationType !== 'POP') {
      document.documentElement.scrollTop = 0;
      mainRef.current.focus({ preventScroll: true });
    }
    setAnnouncement(mainRef.current.querySelector('h1')?.textContent ?? '');
    settleRouteTransition();
  }, [pathname, navigationType, mainRef]);

  return announcement;
}

/** How long the all-clear stays up after the connection returns. */
const BACK_ONLINE_MS = 4000;

function ConnectionNotice() {
  const online = useOnline();
  const [returned, setReturned] = useState(false);
  const wasOnline = useRef(online);

  useEffect(() => {
    if (wasOnline.current === online) return undefined;
    wasOnline.current = online;
    setReturned(online);
    if (!online) return undefined;
    const timer = setTimeout(() => setReturned(false), BACK_ONLINE_MS);
    return () => clearTimeout(timer);
  }, [online]);

  return (
    <div aria-live="polite">
      {(!online || returned) && (
        <p className="animate-arrive mx-auto flex max-w-6xl items-center gap-2 px-4 pb-3 text-sm font-semibold sm:px-6">
          <WifiOff className="size-4 shrink-0" aria-hidden="true" />
          {online
            ? 'Back online. Nothing was waiting to be sent.'
            : "You're offline. Every tool still works, because none of them needs a server."}
        </p>
      )}
    </div>
  );
}

export function Layout({ children }) {
  const mainRef = useRef(null);
  const announcement = useArrival(mainRef);

  return (
    <div className="flex min-h-screen flex-col bg-paper font-sans text-ink">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <header>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4 sm:px-6">
          <Link
            to="/"
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-control sm:gap-3"
          >
            <Mark />
            <span className="heading text-2xl max-[24.5rem]:text-xl max-[22rem]:sr-only sm:text-[1.75rem]">
              Strongroom
            </span>
          </Link>

          <div className="-mr-2.5 flex items-center">
            <nav aria-label="Site">
              <ul className="flex items-center">
                <li>
                  <HeaderLink to="/how-it-works">How it works</HeaderLink>
                </li>
                <li>
                  <HeaderLink to="/privacy">Privacy</HeaderLink>
                </li>
              </ul>
            </nav>
            <QuickSwitcher />
            <DisplaySettings />
          </div>
        </div>
        <ConnectionNotice />
      </header>

      <main
        ref={mainRef}
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 pt-3 pb-14 focus:outline-none sm:px-6 sm:pt-6 sm:pb-20"
      >
        {children}
      </main>

      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <footer className="border-t-2 border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-ink-muted">
            © 2025-2026{' '}
            <a
              href="https://rezalabs.com"
              className="decoration-accent decoration-2 underline-offset-4 hover:underline"
            >
              RezaLabs
            </a>
          </p>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
            <li>
              <FooterLink to="/how-it-works">How it works</FooterLink>
            </li>
            <li>
              <FooterLink to="/privacy">Privacy</FooterLink>
            </li>
            <li>
              <FooterLink to="/terms">Terms</FooterLink>
            </li>
            <li>
              <a
                href="https://github.com/rezalabs/strongroom"
                className="inline-flex min-h-8 items-center gap-1.5 decoration-accent decoration-2 underline-offset-4 hover:underline"
              >
                <Github className="size-4" aria-hidden="true" />
                rezalabs/Strongroom
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}

function HeaderLink({ to, children }) {
  const { pathname } = useLocation();
  return (
    <Link
      to={to}
      className="header-link"
      aria-current={pathname === to ? 'page' : undefined}
    >
      {children}
    </Link>
  );
}

function FooterLink({ to, children }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-8 items-center decoration-accent decoration-2 underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}
