import React from 'react';

const DIGIT_RUN = /(\d+)/;

/**
 * Splits text into runs so digits can be told apart from look-alike letters
 * such as O and l.
 * @param {string} text
 * @returns {React.ReactNode[]}
 */
function markDigitRuns(text) {
  return text
    .split(DIGIT_RUN)
    .filter(Boolean)
    .map((run, index) =>
      DIGIT_RUN.test(run) ? (
        <span key={index} className="value-digit">
          {run}
        </span>
      ) : (
        run
      )
    );
}

/**
 * Renders a value as alternately tinted blocks so long secrets can be read
 * and compared a block at a time. Only spans are added between characters,
 * so the text content, a text selection, and a copy stay identical to the
 * value itself.
 *
 * @param {object} props
 * @param {string[]} props.groups - Consecutive pieces of the value, in order
 * @param {string} [props.separator] - Text rendered between groups
 * @param {boolean} [props.markDigits] - Color digit runs to separate them from letters
 * @param {string} [props.className]
 */
export function GroupedValue({
  groups,
  separator = '',
  markDigits = false,
  className = '',
}) {
  return (
    <span className={`value ${className}`}>
      {groups.map((group, index) => (
        <React.Fragment key={index}>
          {index > 0 && separator && (
            <span className="value-separator">{separator}</span>
          )}
          <span
            className={
              index % 2 === 1 ? 'value-group value-group-alt' : 'value-group'
            }
            style={{ '--index': index }}
          >
            {markDigits ? markDigitRuns(group) : group}
          </span>
        </React.Fragment>
      ))}
    </span>
  );
}
