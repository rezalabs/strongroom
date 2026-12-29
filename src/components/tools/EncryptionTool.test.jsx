import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { EncryptionTool } from './EncryptionTool';
import { renderWithProviders } from '../../test/renderWithProviders';

const PLAINTEXT = 'top secret message';
const PASSWORD = 'correct horse battery staple';

function findResultTextarea() {
  return screen.getAllByRole('textbox').find((element) => element.readOnly);
}

async function waitForResult() {
  return waitFor(() => {
    const textarea = findResultTextarea();
    if (!textarea || !textarea.value) {
      throw new Error('Result is not rendered yet');
    }
    return textarea.value;
  });
}

function typeInto(placeholder, value) {
  fireEvent.change(screen.getByPlaceholderText(placeholder), {
    target: { value },
  });
}

async function encryptText() {
  typeInto('What needs locking up?', PLAINTEXT);
  typeInto('You need this again to decrypt', PASSWORD);
  fireEvent.click(screen.getByRole('button', { name: /Encrypt text/ }));
  return waitForResult();
}

function switchToDecryptMode() {
  fireEvent.click(screen.getByRole('button', { name: 'Decrypt' }));
}

async function decryptText(ciphertext, password) {
  typeInto('Paste the encrypted text', ciphertext);
  typeInto('The one it was encrypted with', password);
  fireEvent.click(screen.getByRole('button', { name: /Decrypt text/ }));
}

describe('EncryptionTool', () => {
  it('requires both text and a password before encrypting', () => {
    renderWithProviders(<EncryptionTool />);

    fireEvent.click(screen.getByRole('button', { name: /Encrypt text/ }));

    const toast = screen.getByText('Add some text and a passphrase first');
    expect(toast.parentElement).toHaveClass('bg-danger-wash');
    expect(findResultTextarea()).not.toBeDefined();
  });

  it('decrypts text that was encrypted with the same password', async () => {
    renderWithProviders(<EncryptionTool />);

    const ciphertext = await encryptText();
    expect(ciphertext).not.toBe(PLAINTEXT);

    switchToDecryptMode();
    await decryptText(ciphertext, PASSWORD);

    expect(await waitForResult()).toBe(PLAINTEXT);
  });

  it('reports a failure when the decryption password is wrong', async () => {
    renderWithProviders(<EncryptionTool />);

    const ciphertext = await encryptText();
    switchToDecryptMode();
    await decryptText(ciphertext, 'wrong password');

    const messages = await screen.findAllByText(
      "Couldn't decrypt. The passphrase is wrong, or part of the text is missing."
    );
    expect(messages).toHaveLength(2);
  });

  it('rejects ciphertext that is not valid base64', async () => {
    renderWithProviders(<EncryptionTool />);
    switchToDecryptMode();

    await decryptText('not base64!', PASSWORD);

    const messages = await screen.findAllByText(
      "That isn't Strongroom ciphertext. Paste the whole encrypted text."
    );
    expect(messages).toHaveLength(2);
  });

  it('rejects valid base64 that is not an encrypted payload', async () => {
    renderWithProviders(<EncryptionTool />);
    switchToDecryptMode();

    await decryptText(btoa('plain text, not json'), PASSWORD);

    const messages = await screen.findAllByText(
      "Couldn't decrypt. The passphrase is wrong, or part of the text is missing."
    );
    expect(messages).toHaveLength(2);
  });

  it('copies the result and confirms with a toast', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    renderWithProviders(<EncryptionTool />);

    const ciphertext = await encryptText();
    fireEvent.click(screen.getByTitle('Copy result'));

    expect(writeText).toHaveBeenCalledWith(ciphertext);
    expect(await screen.findByText('Result copied')).toBeInTheDocument();
  });

  it('toggles the password field visibility with a labelled control', () => {
    renderWithProviders(<EncryptionTool />);
    const passwordField = screen.getByPlaceholderText(
      'You need this again to decrypt'
    );

    expect(passwordField).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(passwordField).toHaveAttribute('type', 'text');

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(passwordField).toHaveAttribute('type', 'password');
  });

  it('submits from the passphrase field and shows that it is working', async () => {
    renderWithProviders(<EncryptionTool />);
    typeInto('What needs locking up?', PLAINTEXT);
    typeInto('You need this again to decrypt', PASSWORD);

    fireEvent.submit(
      screen.getByPlaceholderText('You need this again to decrypt').form
    );

    expect(screen.getByRole('button', { name: 'Encrypting' })).toHaveAttribute(
      'aria-busy',
      'true'
    );
    await waitForResult();
    expect(
      screen.getByRole('button', { name: 'Encrypt text' })
    ).toHaveAttribute('aria-busy', 'false');
  });

  it('carries a result over to decryption for a check', async () => {
    renderWithProviders(<EncryptionTool />);
    const ciphertext = await encryptText();

    fireEvent.click(screen.getByRole('button', { name: 'Try decrypting it' }));
    expect(screen.getByPlaceholderText('Paste the encrypted text')).toHaveValue(
      ciphertext
    );

    fireEvent.click(screen.getByRole('button', { name: /Decrypt text/ }));
    expect(await waitForResult()).toBe(PLAINTEXT);
  });

  it('drops a result once the text above it changes', async () => {
    renderWithProviders(<EncryptionTool />);
    await encryptText();

    typeInto('What needs locking up?', 'something else');

    expect(findResultTextarea()).toBeUndefined();
  });

  it('drops a result and its copy control once the passphrase changes', async () => {
    renderWithProviders(<EncryptionTool />);
    await encryptText();

    typeInto('You need this again to decrypt', 'a different passphrase');

    expect(findResultTextarea()).toBeUndefined();
    expect(screen.queryByTitle('Copy result')).not.toBeInTheDocument();
  });

  it('warns about a weak passphrase without blocking it', () => {
    renderWithProviders(<EncryptionTool />);

    typeInto('You need this again to decrypt', 'hunter2');

    expect(screen.getByText(/so make it longer/)).toBeInTheDocument();
  });

  it('clears the text, the passphrase, and the result', async () => {
    renderWithProviders(<EncryptionTool />);
    await encryptText();

    fireEvent.click(screen.getByRole('button', { name: 'Clear everything' }));

    expect(screen.getByPlaceholderText('What needs locking up?')).toHaveValue(
      ''
    );
    expect(
      screen.getByPlaceholderText('You need this again to decrypt')
    ).toHaveValue('');
    expect(findResultTextarea()).toBeUndefined();
  });
});
