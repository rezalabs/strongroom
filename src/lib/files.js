/**
 * FileReader keeps file reading working in browsers and in jsdom, where
 * Blob.text() and Blob.arrayBuffer() are not implemented.
 * @param {(reader: FileReader) => void} start
 * @returns {Promise<any>}
 */
function read(start) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    start(reader);
  });
}

/**
 * @param {Blob} file
 * @returns {Promise<string>}
 */
export function readFileAsText(file) {
  return read((reader) => reader.readAsText(file));
}

/**
 * @param {Blob} file
 * @returns {Promise<ArrayBuffer>}
 */
export function readFileAsBuffer(file) {
  return read((reader) => reader.readAsArrayBuffer(file));
}

/**
 * Saves text as a file on the device, without any request.
 * @param {string} name
 * @param {string} text
 * @param {string} [type]
 */
export function downloadText(name, text, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // The browser starts reading the blob after click() returns; revoking at
  // once can cancel the download before it begins.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
