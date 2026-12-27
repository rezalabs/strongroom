import React from 'react';
import { Helmet } from 'react-helmet-async';
import { Engraving } from './ui/Engraving';
import { canonicalUrl } from '../lib/basePath';

/**
 * @param {Object} props
 * @param {string} props.title - Page title and main heading
 * @param {string} [props.description] - Meta description
 * @param {string} [props.canonical] - App-absolute path of the page's canonical URL; omitted for pages that must not declare one
 * @param {React.ReactNode} props.lead - Opening statement, shown on the plate
 * @param {import('../lib/engravings').EngravingName} props.engraving - Engraving on the plate
 * @param {React.ReactNode} props.children
 */
export function PageLayout({
  title,
  description,
  canonical,
  lead,
  engraving,
  children,
}) {
  return (
    <article>
      <Helmet>
        <title>{title}</title>
        {description && <meta name="description" content={description} />}
        {canonical && <link rel="canonical" href={canonicalUrl(canonical)} />}
      </Helmet>

      <header
        data-ink="vault"
        className="plate mb-10 p-5 sm:mb-14 sm:px-10 sm:py-12"
      >
        <div className="plate-art">
          <Engraving name={engraving} />
        </div>
        <h1 className="heading relative max-w-xl text-display">{title}</h1>
        <div className="relative mt-5 max-w-xl text-lg leading-relaxed">
          {lead}
        </div>
      </header>

      <div className="mx-auto max-w-[68ch]">{children}</div>
    </article>
  );
}
