import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { GroupedValue } from './GroupedValue';
import { chunkValue } from '../../lib/chunkValue';

describe('GroupedValue', () => {
  it('keeps the text content identical to the value', () => {
    const value = 'Ab1!Cd2@Ef3#';
    const { container } = render(
      <GroupedValue groups={chunkValue(value, 4)} markDigits />
    );

    expect(container.textContent).toBe(value);
  });

  it('renders the separator between groups only', () => {
    const { container } = render(
      <GroupedValue groups={['acid', 'acorn', 'acre']} separator="-" />
    );

    expect(container.textContent).toBe('acid-acorn-acre');
    expect(container.querySelectorAll('.value-separator')).toHaveLength(2);
  });

  it('tints every second group', () => {
    const { container } = render(
      <GroupedValue groups={['aaaa', 'bbbb', 'cccc', 'dddd']} />
    );

    const alternates = Array.from(
      container.querySelectorAll('.value-group-alt'),
      (group) => group.textContent
    );
    expect(alternates).toEqual(['bbbb', 'dddd']);
  });

  it('marks digit runs only when asked', () => {
    const { container, rerender } = render(
      <GroupedValue groups={['a10O', 'l1x9']} markDigits />
    );

    expect(
      Array.from(
        container.querySelectorAll('.value-digit'),
        (digit) => digit.textContent
      )
    ).toEqual(['10', '1', '9']);

    rerender(<GroupedValue groups={['a10O', 'l1x9']} />);

    expect(container.querySelectorAll('.value-digit')).toHaveLength(0);
  });
});
