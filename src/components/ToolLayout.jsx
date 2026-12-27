import React from 'react';
import { Helmet } from 'react-helmet-async';
import { ToolNav } from './ToolNav';
import { Engraving } from './ui/Engraving';
import { TOOLS } from '../constants/dashboard';
import { canonicalUrl } from '../lib/basePath';

/**
 * Frame of every tool page: the ink plate with the title and the tool's main
 * subject, and below it whatever sets that subject up or explains it.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} props.description - Shown under the title, and the meta description
 * @param {string} props.canonical - Path of the page, which also names its tool
 * @param {React.ReactNode} props.stage - Content of the plate
 * @param {boolean} [props.locked] - Whether the plate's bolts are thrown
 * @param {string} [props.digest] - Hex digest the engraving is drawn from, for the hash tool
 * @param {React.ReactNode} props.children
 */
export function ToolLayout({
  title,
  description,
  canonical,
  stage,
  locked = false,
  digest,
  children,
}) {
  const tool = TOOLS.find(({ id }) => canonical === `/tools/${id}`);

  return (
    <div className="lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10">
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={description} />
        <link rel="canonical" href={canonicalUrl(canonical)} />
      </Helmet>

      <ToolNav />

      <div data-ink={tool.id} className="tool-body min-w-0">
        <div className="plate-frame">
          <div className="bolts" data-thrown={locked} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="plate p-5 sm:p-8">
            <div className="plate-art">
              <Engraving name={tool.engraving} digest={digest} />
            </div>
            <header className="relative mb-6 sm:mb-8">
              <h1 className="heading text-display">{title}</h1>
              <p className="mt-3 max-w-lg text-lg sm:max-w-[min(32rem,64%)] leading-snug">
                {description}
              </p>
            </header>
            <div className="relative">{stage}</div>
          </div>
        </div>

        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}
