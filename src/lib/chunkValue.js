/**
 * Cuts a value into consecutive pieces of a fixed length; the last piece
 * holds the remainder.
 * @param {string} value
 * @param {number} size - Characters per piece, at least 1
 * @returns {string[]}
 */
export function chunkValue(value, size) {
  const chunks = [];
  for (let start = 0; start < value.length; start += size) {
    chunks.push(value.slice(start, start + size));
  }
  return chunks;
}
