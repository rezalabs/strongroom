const BYTE_UNITS = ['bytes', 'KB', 'MB', 'GB'];

/**
 * @param {number} bytes
 * @returns {string} Size with one decimal at most, such as "4.2 MB"
 */
export function formatBytes(bytes) {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${unit === 0 ? value : Number(value.toFixed(1))} ${BYTE_UNITS[unit]}`;
}

/** Guessing speed the estimate assumes: a fast offline attack on a weak hash. */
const GUESSES_PER_SECOND = 1e10;

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;

/** Largest first, so the first unit that fits is the most readable one. */
const TIME_UNITS = [
  { seconds: 1e9 * YEAR, one: 'a billion years', many: 'billion years' },
  { seconds: 1e6 * YEAR, one: 'a million years', many: 'million years' },
  { seconds: 1e3 * YEAR, one: 'a thousand years', many: 'thousand years' },
  { seconds: YEAR, one: '1 year', many: 'years' },
  { seconds: DAY, one: '1 day', many: 'days' },
  { seconds: HOUR, one: '1 hour', many: 'hours' },
  { seconds: MINUTE, one: '1 minute', many: 'minutes' },
  { seconds: 1, one: '1 second', many: 'seconds' },
];

/**
 * Describes how long an attacker needs on average, which is the time to try
 * half of all possibilities.
 * @param {number} bits - Estimated entropy
 * @returns {string}
 */
export function describeGuessTime(bits) {
  const seconds = 2 ** (bits - 1) / GUESSES_PER_SECOND;
  if (seconds < 1) return 'less than a second';
  if (seconds > 1e3 * TIME_UNITS[0].seconds) {
    return 'more than a trillion years';
  }
  const unit = TIME_UNITS.find((candidate) => seconds >= candidate.seconds);
  const amount = Math.floor(seconds / unit.seconds);
  return amount === 1 ? `about ${unit.one}` : `about ${amount} ${unit.many}`;
}
