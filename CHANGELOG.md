# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.1] - 2026-12-29

### Fixed

- Link the RezaLabs maker credit in the README and footer to its website.
- Encryption Tool: clear the result and its copy controls when the passphrase changes, so a visible result always matches the passphrase above it.
- Password Strength: estimate recognized EFF short wordlist passphrases from their words and explain that the pattern estimate can overrate word-based phrases.

## [1.0.0] - 2026-12-27

First release.

### Added

- A password ready to copy on the home page, drawn to the saved generator settings.
- Password Generator: 8 to 64 characters from four character sets and two symbol sets, an entropy estimate, an option to leave out look-alike characters, and the last five replaced values, kept in memory.
- Passphrase Generator: words from the 1296-word EFF short wordlist, with a configurable word count, separator, optional capitals and digit, and an entropy estimate.
- Password Strength: analysis of length, character variety, 994 common passwords, repeated blocks, sequences, keyboard patterns, and word-plus-number suffixes, with an average guessing time.
- Hash Generator: SHA-256, SHA-384, and SHA-512 of text or files up to 512 MB, in hexadecimal and base64, with comparison against a published checksum.
- Token Generator: UUID v4, hexadecimal, base64url, and alphanumeric tokens, singly or in batches of 5, 10, or 25, with the number of random bits.
- Encryption Tool: AES-GCM encryption and decryption of text with a passphrase, a warning about a weak one, a one-step check of the result, and a control that clears everything.
- Secure Notes: an encrypted vault with editing, search, copying, a changeable master password, and encrypted backup export and import.
- Secure Notes locks when the tab is hidden, after five minutes without activity, and when another tab changes the notes.
- An option, off by default, to stay unlocked for one minute after leaving the tab.
- Day and Night themes and a Calm mode without movement, which follow the device until changed.
- A tool switcher on Ctrl or Command with K, and Ctrl or Command with Enter to draw a new value in the generators or save a note in Secure Notes.
- A length can be typed into the middle of a dial.
- Password Generator: a list of your own symbols, for sites that accept only some.
- Token Generator: a batch can be saved as a text file.
- An unsaved note is kept in memory while you use another tool.
- Remembered generator settings, with a reset in Display settings.
- Offline use after the first visit, through a service worker that stores the application files.
- Installable web app manifest with 192 px, 512 px, and maskable icons, a screenshot, a sitemap, and an Express server for self-hosting.
- Configuration through `.env`, with an example file for the build path, site origin, and server port.
- A build that writes a static shell for every route, so a static host answers each page with status 200 and any other path with status 404.

### Security

- Every cryptographic operation uses the Web Crypto API: PBKDF2-HMAC-SHA-256 at 600,000 iterations, AES-GCM with a 256-bit key, a fresh 12-byte IV and 16-byte salt per save, and `crypto.getRandomValues` for every generated value.
- Secure Notes writes only ciphertext to `localStorage` and keeps no plaintext outside the open tab.
- The built site makes no third-party request: fonts are self-hosted and the Content Security Policy keeps scripts, connections, and fonts same-origin.
