import { describe, it, expect, vi, afterEach } from 'vitest';
import { downloadText } from './files';

const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');

afterEach(() => {
  if (originalCreate) {
    Object.defineProperty(URL, 'createObjectURL', originalCreate);
  } else {
    delete URL.createObjectURL;
  }
  if (originalRevoke) {
    Object.defineProperty(URL, 'revokeObjectURL', originalRevoke);
  } else {
    delete URL.revokeObjectURL;
  }
});

describe('downloadText', () => {
  it('clicks a named download link and revokes the blob URL after the browser can start it', () => {
    vi.useFakeTimers();
    let blob;
    const createObjectURL = vi.fn((value) => {
      blob = value;
      return 'blob:strongroom-test';
    });
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    let clicked;
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function () {
        clicked = { href: this.href, download: this.download };
      });

    downloadText('tokens.txt', 'one\ntwo\n', 'text/plain');

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe('text/plain');
    expect(clicked).toEqual({
      href: 'blob:strongroom-test',
      download: 'tokens.txt',
    });
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
    expect(revokeObjectURL).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:strongroom-test');
  });
});
