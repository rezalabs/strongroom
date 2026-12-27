import React from 'react';

/**
 * One-sentence status message inside a tool.
 *
 * @param {object} props
 * @param {'danger' | 'warning' | 'success'} props.tone
 * @param {React.ElementType} props.icon
 * @param {React.ReactNode} props.children
 */
export function Callout({ tone, icon: Icon, children }) {
  return (
    <div className={`callout callout-${tone} animate-arrive`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p className="font-semibold">{children}</p>
    </div>
  );
}
