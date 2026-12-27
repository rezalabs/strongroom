import React, { useMemo } from 'react';
import { ENGRAVING_SIZE, engravingPath } from '../../lib/engravings';

/**
 * Decorative line drawing behind a plate or door. The surrounding element
 * sets its color, and src/index.css places each drawing and says how it moves.
 *
 * @param {object} props
 * @param {import('../../lib/engravings').EngravingName} props.name
 * @param {string} [props.digest] - Hex digest for the `board` engraving
 */
export function Engraving({ name, digest }) {
  const path = useMemo(() => engravingPath(name, digest), [name, digest]);
  return (
    <svg
      viewBox={`0 0 ${ENGRAVING_SIZE} ${ENGRAVING_SIZE}`}
      className="engraving"
      data-engraving={name}
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}
