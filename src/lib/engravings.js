/**
 * Line engravings for the plates and box doors. Each one is a different kind
 * of drawing taken from what its tool does, so a tool can be recognized by
 * its texture as well as its ink. Every function returns SVG path data for a
 * square of ENGRAVING_SIZE, meant to sit in the upper right of a plate.
 */
export const ENGRAVING_SIZE = 200;

const SIZE = ENGRAVING_SIZE;
const CENTER = SIZE / 2;

const point = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const line = (x1, y1, x2, y2) => `M${point(x1, y1)}L${point(x2, y2)}`;
const range = (count) => Array.from({ length: count }, (_, index) => index);

const polar = (radius, degrees) => {
  const angle = (degrees * Math.PI) / 180;
  return [CENTER + radius * Math.cos(angle), CENTER + radius * Math.sin(angle)];
};

const circle = (radius) =>
  `M${point(CENTER - radius, CENTER)}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0`;

/** Home page password: the face of a safe, rings and graduations. */
function safe() {
  const ticks = range(120).map((index) => {
    const outer = 92;
    const inner = index % 10 === 0 ? 70 : index % 5 === 0 ? 78 : 84;
    return line(...polar(inner, index * 3), ...polar(outer, index * 3));
  });
  const spokes = range(5).flatMap((index) =>
    [-5, 5].map((offset) =>
      line(
        ...polar(16, index * 72 - 90 + offset * 3),
        ...polar(58, index * 72 - 90 + offset)
      )
    )
  );
  return [100, 96, 62, 58, 16, 12].map(circle).concat(ticks, spokes).join('');
}

/**
 * Passwords: a maze whose every tile fell one of two ways. The sequence is
 * fixed, because decoration has to look the same on every visit; nothing
 * secret may ever be drawn from it.
 */
function maze() {
  const tile = 20;
  let state = 7;
  return range((SIZE / tile) ** 2)
    .map((index) => {
      state = (state * 1103515245 + 12345) % 2 ** 31;
      const x = (index % (SIZE / tile)) * tile;
      const y = Math.floor(index / (SIZE / tile)) * tile;
      const half = tile / 2;
      const arc = `a${half} ${half} 0 0`;
      return state > 2 ** 30
        ? `M${x + half} ${y}${arc} 1 ${-half} ${half}M${x + tile} ${y + half}${arc} 0 ${-half} ${half}`
        : `M${x + half} ${y}${arc} 0 ${half} ${half}M${x} ${y + half}${arc} 1 ${half} ${half}`;
    })
    .join('');
}

/** Passphrases: strands plaited into ropes, as words are into a phrase. */
function braid() {
  const half = 25;
  // Control points that turn a cubic curve into half a sine wave.
  const near = half * 0.364;
  const far = half * 0.636;
  const strand = (y, height) =>
    `M0 ${y}` +
    range(SIZE / half)
      .map((index) => {
        const rise = index % 2 === 0 ? height : -height;
        return `c${near} ${rise} ${far} ${rise} ${half} 0`;
      })
      .join('');
  return [22, 74, 126, 178]
    .flatMap((middle) =>
      [-6, -3, 0, 3, 6].flatMap((offset) => [
        strand(middle + offset, 22),
        strand(middle + offset, -22),
      ])
    )
    .join('');
}

/** Strength: columns that climb, each a little steeper than the last. */
function columns() {
  const width = 14;
  const gap = 6;
  return range(SIZE / (width + gap))
    .map((index) => {
      const x = index * (width + gap) + gap;
      const top = SIZE - 24 - 172 * (index / 9) ** 1.5;
      const hatch = range(Math.floor((SIZE - top) / 5)).map((row) =>
        line(x, SIZE - row * 5, x + width, SIZE - row * 5)
      );
      return `M${x} ${SIZE}V${top.toFixed(1)}h${width}V${SIZE}${hatch.join('')}`;
    })
    .join('');
}

/** SHA-256 of nothing, which is what an empty field holds. */
const EMPTY_DIGEST =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

const HATCH_COUNTS = [1, 3, 5, 8];

/**
 * Hashes: the first 64 hex digits of the digest on an 8 by 8 board. Each of
 * the 16 digits has its own hatching, four directions by four densities, so
 * a SHA-256 digest is drawn completely.
 * @param {string} [digest] - In hex
 */
function board(digest = EMPTY_DIGEST) {
  const cell = SIZE / 8;
  const pad = 2;
  const inner = cell - 2 * pad;
  return range(64)
    .map((index) => {
      const value = parseInt(digest[index], 16);
      const x = (index % 8) * cell + pad;
      const y = Math.floor(index / 8) * cell + pad;
      const count = HATCH_COUNTS[value >> 2];
      const direction = value & 3;
      return range(count)
        .map((step) => {
          const along = ((step + 0.5) / count) * inner;
          if (direction === 0) return line(x, y + along, x + inner, y + along);
          if (direction === 1) return line(x + along, y, x + along, y + inner);
          // Diagonals run over the cell twice as far to reach both corners.
          const reach = 2 * along;
          const start = Math.max(0, reach - inner);
          const end = Math.min(inner, reach);
          return direction === 2
            ? line(x + start, y + reach - start, x + end, y + reach - end)
            : line(
                x + inner - start,
                y + reach - start,
                x + inner - end,
                y + reach - end
              );
        })
        .join('');
    })
    .join('');
}

/** Tokens: a comb of identical cells, no two of them in the same place. */
function honeycomb() {
  const radius = 17;
  const stepX = radius * Math.sqrt(3);
  const stepY = radius * 1.5;
  const hexagon = (x, y, size) =>
    `M${range(6)
      .map((corner) => {
        const angle = ((corner * 60 - 90) * Math.PI) / 180;
        return point(x + size * Math.cos(angle), y + size * Math.sin(angle));
      })
      .join('L')}Z`;
  return range(9)
    .flatMap((row) =>
      range(8).flatMap((column) => {
        const x = column * stepX + (row % 2 ? stepX / 2 : 0);
        const y = row * stepY;
        const cell = [hexagon(x, y, radius - 1.5)];
        if ((row * 3 + column * 5) % 4 === 0) {
          cell.push(hexagon(x, y, radius - 6), hexagon(x, y, radius - 10.5));
        }
        return cell;
      })
    )
    .join('');
}

/** Encryption: ruled lines of plain text that turn into noise. */
function scramble() {
  const step = 5;
  return range(22)
    .map((row) => {
      const y = 8 + row * 8.8;
      return range(SIZE / step + 1)
        .map((index) => {
          const x = index * step;
          const strength = 15 * Math.max(0, (x - 40) / 160) ** 1.6;
          const noise =
            Math.sin(x * 0.29 + row * 2.4) + Math.sin(x * 0.17 + row * 5.1);
          return `${index === 0 ? 'M' : 'L'}${point(x, y + strength * noise)}`;
        })
        .join('');
    })
    .join('');
}

/** Notes: a stack of paper with the ruled top sheet in front. */
function sheets() {
  const width = 118;
  const height = 150;
  const x = 74;
  const y = 14;
  const fold = 22;
  // Only the edges that stick out from under the sheet above are drawn.
  const below = range(9).map((index) => {
    const shift = (index + 1) * 7;
    return `M${x - shift} ${y + shift - 7}V${y + height + shift}H${x + width - shift + 7}`;
  });
  const front = `M${x} ${y}V${y + height}H${x + width}V${y + fold}l${-fold} ${-fold}ZM${x + width - fold} ${y}v${fold}h${fold}`;
  const rules = range(9).map((index) => {
    const row = y + 36 + index * 12;
    return line(x + 14, row, x + width - (index % 3 === 2 ? 46 : 14), row);
  });
  return [front, ...below, ...rules].join('');
}

/** Banknote rosette: two wheels turning against each other. */
function rosette() {
  const depth = 0.6;
  const points = 720;
  const scale = CENTER / (1 + depth);
  return `${range(points)
    .map((index) => {
      const angle = (index / points) * 2 * Math.PI;
      const x = Math.cos(8 * angle) + depth * Math.cos(27 * angle);
      const y = Math.sin(8 * angle) - depth * Math.sin(27 * angle);
      return `${index === 0 ? 'M' : 'L'}${point(CENTER + x * scale, CENTER + y * scale)}`;
    })
    .join('')}Z`;
}

const ENGRAVINGS = {
  safe,
  maze,
  braid,
  columns,
  board,
  honeycomb,
  scramble,
  sheets,
  rosette,
};

/** @typedef {keyof typeof ENGRAVINGS} EngravingName */

/**
 * @param {EngravingName} name
 * @param {string} [digest] - Hex digest to draw, used by `board` only
 * @returns {string} SVG path data
 */
export function engravingPath(name, digest) {
  return name === 'board' ? board(digest) : ENGRAVINGS[name]();
}
