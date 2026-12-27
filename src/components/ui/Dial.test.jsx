import React, { useState } from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Dial } from './Dial';

/** Drawn at its own scale: 240 by 252, with the center at (120, 138). */
const BOX = { left: 0, top: 0, width: 240, height: 252 };
const CENTER = { x: 120, y: 138 };

function Harness({ initial = 16, min = 8, max = 64 }) {
  const [value, setValue] = useState(initial);
  return (
    <Dial
      label="Length"
      unit="characters"
      value={value}
      min={min}
      max={max}
      major={8}
      onChange={setValue}
    />
  );
}

function pointAt(degrees) {
  const radians = (degrees * Math.PI) / 180;
  return {
    button: 0,
    pointerId: 1,
    clientX: CENTER.x + 100 * Math.cos(radians),
    clientY: CENTER.y + 100 * Math.sin(radians),
  };
}

/** Turns the face by hand, in steps small enough to follow. */
function turn(body, from, to) {
  const fire = (type, degrees) => {
    const { button, pointerId, clientX, clientY } = pointAt(degrees);
    const event = new MouseEvent(type, {
      bubbles: true,
      button,
      clientX,
      clientY,
    });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    fireEvent(body, event);
  };
  const steps = Math.ceil(Math.abs(to - from) / 10);
  fire('pointerdown', from);
  for (let step = 1; step <= steps; step += 1) {
    fire('pointermove', from + ((to - from) * step) / steps);
  }
  fire('pointerup', to);
}

describe('Dial', () => {
  beforeEach(() => {
    Element.prototype.setPointerCapture ??= () => {};
  });

  function renderDial(props) {
    const { container } = render(<Harness {...props} />);
    const body = container.querySelector('.dial-body');
    body.getBoundingClientRect = () => /** @type {DOMRect} */ (BOX);
    return body;
  }
  const value = () => Number(screen.getByRole('slider').value);

  it('is a labelled native slider that reads its value with the unit', () => {
    renderDial();

    const slider = screen.getByRole('slider', { name: 'Length' });
    expect(slider).toHaveAttribute('min', '8');
    expect(slider).toHaveAttribute('max', '64');
    expect(slider).toHaveAttribute('aria-valuetext', '16 characters');
  });

  it('raises the value when turned right, one notch every six degrees', () => {
    turn(renderDial(), -90, -30);
    expect(value()).toBe(26);
  });

  it('lowers the value when turned left', () => {
    turn(renderDial(), -90, -120);
    expect(value()).toBe(11);
  });

  it('follows the hand across the point where the angle wraps', () => {
    turn(renderDial(), 160, 220);
    expect(value()).toBe(26);
  });

  it('stops at both ends however far it is turned', () => {
    const body = renderDial();
    turn(body, 0, 700);
    expect(value()).toBe(64);
    turn(body, 0, -900);
    expect(value()).toBe(8);
  });

  it('moves one step with the buttons and marks the end as reached', () => {
    renderDial({ initial: 63 });
    const more = screen.getByRole('button', { name: 'Length: one more' });

    fireEvent.click(more);
    expect(value()).toBe(64);
    expect(more).toHaveAttribute('aria-disabled', 'true');

    fireEvent.click(more);
    expect(value()).toBe(64);
  });

  it('does not call onChange when a button at its limit is pressed', () => {
    const onChange = vi.fn();
    render(
      <Dial
        label="Length"
        unit="characters"
        value={64}
        min={8}
        max={64}
        major={8}
        onChange={onChange}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Length: one more' }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('numbers the major marks around the current value', () => {
    const { container } = render(<Harness />);
    const numbers = Array.from(
      container.querySelectorAll('.dial-face text'),
      (text) => text.textContent
    );
    expect(numbers).toEqual(['8', '24', '32', '40']);
  });
});
