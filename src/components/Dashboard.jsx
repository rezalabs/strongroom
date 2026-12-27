import React from 'react';
import { Helmet } from 'react-helmet-async';
import { QuickPassword } from './QuickPassword';
import { ToolLink } from './ToolLink';
import { Engraving } from './ui/Engraving';
import { TOOLS } from '../constants/dashboard';
import { canonicalUrl } from '../lib/basePath';

export function Dashboard() {
  return (
    <>
      <Helmet>
        <title>Tools</title>
        <meta
          name="description"
          content="Client-side security tools: password and passphrase generators, strength analysis, hashing, encryption, and secure notes. All processing happens locally in your browser."
        />
        <link rel="canonical" href={canonicalUrl('/')} />
      </Helmet>

      <div className="mb-6 flex flex-col gap-x-6 gap-y-2 sm:mb-8 sm:flex-row sm:items-baseline">
        <h1 className="heading text-display">Tools</h1>
        <p className="text-lg text-ink-muted">
          Pick a tool and get on with it.
        </p>
      </div>

      <div className="wall">
        <QuickPassword />
        {/* The list box is dropped so doors join the wall; the role stays. */}
        <ul role="list" className="contents">
          {TOOLS.map((tool, index) => {
            const Icon = tool.icon;
            const isLast = index === TOOLS.length - 1;
            return (
              <li
                key={tool.id}
                data-ink={tool.id}
                className={isLast ? 'wall-wide' : undefined}
              >
                <ToolLink to={`/tools/${tool.id}`} className="box">
                  <span className="box-door">
                    <Engraving name={tool.engraving} />
                    <Icon
                      className="relative size-7"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="relative block">
                      <span className="heading block text-title">
                        {tool.title}
                      </span>
                      <span className="mt-2 block text-[0.9375rem] leading-snug">
                        {tool.desc}
                      </span>
                    </span>
                  </span>
                </ToolLink>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
