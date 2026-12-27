import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, waitFor, act } from '@testing-library/react';
import { HashGenerator } from './HashGenerator';
import { renderWithProviders } from '../../test/renderWithProviders';

const SHA256_OF_ABC =
  'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
const SHA256_OF_ABC_BASE64 = 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=';
const SHA512_OF_ABC =
  'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f';

function typeInput(value) {
  fireEvent.change(screen.getByPlaceholderText('Type or paste text to hash'), {
    target: { value },
  });
}

function outputFor(label) {
  return screen.getByLabelText(`Copy ${label}`).previousElementSibling;
}

/**
 * Waits until the labelled output shows exactly the expected value. The
 * value is split into display groups, so it is compared as text content.
 */
async function expectOutput(label, value) {
  await waitFor(() => {
    expect(outputFor(label).textContent).toBe(value);
  });
}

describe('HashGenerator', () => {
  it('shows no hash and no progress message for empty input', () => {
    renderWithProviders(<HashGenerator />);

    expect(screen.queryByText('Hex')).not.toBeInTheDocument();
    expect(screen.queryByText('Working out the hash')).not.toBeInTheDocument();
  });

  it('hashes the input with SHA-256 into the known digest', async () => {
    renderWithProviders(<HashGenerator />);

    typeInput('abc');

    await expectOutput('Hex', SHA256_OF_ABC);
  });

  it('encodes the SHA-256 digest as base64', async () => {
    renderWithProviders(<HashGenerator />);

    typeInput('abc');

    await expectOutput('Base64', SHA256_OF_ABC_BASE64);
  });

  it('recomputes the digest when the algorithm changes to SHA-512', async () => {
    renderWithProviders(<HashGenerator />);
    typeInput('abc');
    await expectOutput('Hex', SHA256_OF_ABC);

    fireEvent.click(screen.getByRole('radio', { name: 'SHA-512' }));

    await expectOutput('Hex', SHA512_OF_ABC);
  });

  it('copies the exact digest without display grouping', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<HashGenerator />);
    typeInput('abc');
    await expectOutput('Hex', SHA256_OF_ABC);

    fireEvent.click(screen.getByLabelText('Copy Hex'));

    expect(writeText).toHaveBeenCalledWith(SHA256_OF_ABC);
  });

  it('shows an error message instead of a spinner when the digest fails', async () => {
    vi.spyOn(window.crypto.subtle, 'digest').mockRejectedValue(
      new Error('digest unavailable')
    );

    renderWithProviders(<HashGenerator />);
    typeInput('abc');

    expect(
      await screen.findByText(
        "Couldn't make the hash. Reload the page and try again."
      )
    ).toBeInTheDocument();
    expect(screen.queryByText('Hex')).not.toBeInTheDocument();
    expect(screen.queryByText('Working out the hash')).not.toBeInTheDocument();
  });

  it('ignores a digest that resolves after the input changed', async () => {
    const pending = new Map();
    vi.spyOn(window.crypto.subtle, 'digest').mockImplementation(
      (_algorithm, data) =>
        new Promise((resolve) => {
          pending.set(new TextDecoder().decode(data), resolve);
        })
    );

    renderWithProviders(<HashGenerator />);
    typeInput('a');
    typeInput('ab');

    await act(async () => {
      pending.get('ab')(new Uint8Array(32).fill(0xab).buffer);
    });
    await act(async () => {
      pending.get('a')(new Uint8Array(32).fill(0xaa).buffer);
    });

    expect(outputFor('Hex').textContent).toBe('ab'.repeat(32));
  });

  describe('files', () => {
    function chooseFile(file) {
      fireEvent.click(screen.getByRole('button', { name: 'File' }));
      fireEvent.change(screen.getByLabelText(/Choose a file/), {
        target: { files: [file] },
      });
    }

    it('hashes the content of a file', async () => {
      renderWithProviders(<HashGenerator />);

      chooseFile(new File(['abc'], 'letters.txt'));

      expect(screen.getByText('letters.txt')).toBeInTheDocument();
      await expectOutput('Hex', SHA256_OF_ABC);
    });

    it('accepts a dropped file', async () => {
      renderWithProviders(<HashGenerator />);
      fireEvent.click(screen.getByRole('button', { name: 'File' }));

      fireEvent.drop(screen.getByText('Choose a file, or drop one here'), {
        dataTransfer: { files: [new File(['abc'], 'letters.txt')] },
      });

      await expectOutput('Hex', SHA256_OF_ABC);
    });

    it('refuses a file that does not fit in memory and says why', () => {
      renderWithProviders(<HashGenerator />);
      const huge = new File(['abc'], 'disk.iso');
      Object.defineProperty(huge, 'size', { value: 2 * 1024 ** 3 });

      chooseFile(huge);

      expect(
        screen.getByText(/This file is 2 GB. The limit is 512 MB/)
      ).toBeInTheDocument();
      expect(screen.queryByText('Hex')).not.toBeInTheDocument();
    });

    it('reports a file that cannot be read', async () => {
      vi.spyOn(FileReader.prototype, 'readAsArrayBuffer').mockImplementation(
        function fail() {
          this.onerror();
        }
      );
      renderWithProviders(<HashGenerator />);

      chooseFile(new File(['abc'], 'letters.txt'));

      expect(
        await screen.findByText(/Couldn't read that file/)
      ).toBeInTheDocument();
    });
  });

  describe('comparing with a checksum', () => {
    async function compare(checksum) {
      renderWithProviders(<HashGenerator />);
      typeInput('abc');
      await expectOutput('Hex', SHA256_OF_ABC);
      fireEvent.change(screen.getByLabelText(/published checksum/), {
        target: { value: checksum },
      });
    }

    it('confirms a match', async () => {
      await compare(SHA256_OF_ABC.toUpperCase());
      expect(screen.getByText(/^Match\./)).toBeInTheDocument();
    });

    it('warns about a difference', async () => {
      await compare(SHA256_OF_ABC.replace('b', 'c'));
      expect(screen.getByText(/^No match\./)).toBeInTheDocument();
    });

    it('switches to the algorithm the checksum belongs to', async () => {
      await compare(SHA512_OF_ABC);

      fireEvent.click(
        screen.getByRole('button', { name: 'Compare with SHA-512' })
      );

      expect(await screen.findByText(/^Match\./)).toBeInTheDocument();
    });
  });
});
