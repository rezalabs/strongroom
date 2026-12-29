# Strongroom

[![CI](https://img.shields.io/github/actions/workflow/status/rezalabs/strongroom/ci.yml?branch=main)](https://github.com/rezalabs/strongroom/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/github/license/rezalabs/strongroom)](https://github.com/rezalabs/strongroom/blob/main/LICENSE)

Strongroom is a suite of security tools that run entirely in your browser: a password generator, a passphrase generator built on the EFF short wordlist, a password strength analyzer, a hash generator, a token generator, an AES-GCM encryption tool, and an encrypted notes vault. Every operation runs locally through the browser's Web Crypto API. Nothing is sent to a server, no analytics fire, and no account exists to create.

**Use Strongroom:** <https://rezalabs.github.io/strongroom/>

![The Strongroom dashboard listing every tool](public/screenshot.png)

Strongroom is for anyone who needs a secret generated, checked, or encrypted and would rather it never left the device. The whole application is a static site, so it is also a practical reference for client-side cryptography that you can read, audit, fork, and host yourself.

## Tools

- **Password Generator:** random passwords from 8 to 64 characters, with configurable character sets and two symbol sets or a list of your own, at least one character from every set you select, an option to leave out look-alike characters, and a live entropy estimate. The home page offers one ready to copy, drawn to the same settings.
- **Passphrase Generator:** memorable passphrases from the 1296-word EFF short wordlist, with a configurable word count and separator, optional capitals and a digit for sites that insist on them, and a live entropy estimate.
- **Password Strength:** an estimate built from length, character variety, a list of 994 common passwords, repeated blocks, sequences, keyboard patterns, and word plus year suffixes, with a word-based estimate for recognized EFF passphrases, reported with an average guessing time and specific suggestions.
- **Hash Generator:** SHA-256, SHA-384, and SHA-512 digests of any text or of a file up to 512 MB, shown in hex and base64, with a comparison against a published checksum.
- **Token Generator:** UUID v4, hex, base64url, and alphanumeric tokens with a configurable length, one at a time or in batches of 5, 10, or 25 that can be saved as a text file.
- **Encryption Tool:** AES-GCM 256-bit encryption and decryption of arbitrary text, with the key derived from your passphrase by PBKDF2.
- **Secure Notes:** an encrypted notepad. Notes can be edited, searched, and copied, live in `localStorage` as ciphertext, and can be exported and re-imported as an encrypted backup file. The vault locks when the tab is hidden (or one minute later, if you switch that option on), after five minutes without activity, and when another tab changes it.
- **Keyboard:** Ctrl or Command with K goes to any tool, and with Enter draws a new value in the generators or saves a note in Secure Notes.

Display settings offer a Day and a Night theme and a Calm mode without movement. Both follow the device until you choose. Settings are remembered in the browser; generated values never are.

After the first visit the application opens without a connection. It also ships an installable web app manifest, a strict Content Security Policy, a sitemap, and a small Express server for self-hosting.

## Requirements

- **Node.js 22.12 or newer on a supported line**, to build, test, and run the server. The supported lines are Node.js 22, 24, and 26, and `package.json` declares the range.
- **npm**, which ships with Node.js.
- **A current browser.** The interface and its Tailwind-generated styles require Chrome or Edge 111, Firefox 128, or Safari 16.4.
- **A secure context** (HTTPS or `localhost`) for clipboard copying, which the Clipboard API requires.

## Quick start

Clone the repository and install dependencies:

```bash
git clone https://github.com/rezalabs/strongroom.git
cd strongroom
npm install
```

Start the development server:

```bash
npm run dev
```

Open <http://localhost:21042>. Every tool is reachable from the dashboard.

Build the production site:

```bash
npm run build
```

The build lands in `dist/`. Preview it locally with `npm run preview` (on port 23742), or serve it with the included Express server:

```bash
npm start
```

The Express server listens on port 3000, sends security headers, serves each page's static file, and answers any other path with the page-not-found view and status 404.

## Configuration

| Variable           | Type   | Default | Used by                                                                          |
| ------------------ | ------ | ------- | -------------------------------------------------------------------------------- |
| `BASE_URL`         | string | `/`     | Vite at build time, as the base path                                             |
| `VITE_SITE_ORIGIN` | string | empty   | Vite at build time, as the origin for canonical links and the social preview URL |
| `PORT`             | number | `3000`  | The Express server at `npm start`                                                |

Copy [`.env.example`](.env.example) to `.env` to override the defaults locally. Vite reads `BASE_URL` and `VITE_SITE_ORIGIN` from the environment or `.env` during `npm run build`, and `npm start` reads `PORT` from the environment or `.env`.

The GitHub Pages workflow reads the base path and origin from the Pages configuration and sets `BASE_URL` and `VITE_SITE_ORIGIN` for the build, so every canonical link is absolute and the social preview URL in the document head names the deployed site.

The cryptographic parameters and where each is set are documented in [`CONFIG.md`](CONFIG.md): PBKDF2-HMAC-SHA-256 with 600,000 iterations, AES-GCM with a 256-bit key, a fresh 12-byte IV and 16-byte salt per save.

## Deployment

### GitHub Pages

Pushing to `main` runs `.github/workflows/pages.yml`, which calls the CI workflow and deploys the built site only when CI passes. The workflow reads the base path and origin from the repository's GitHub Pages configuration and passes them to the build as `BASE_URL` and `VITE_SITE_ORIGIN`; enable GitHub Pages with GitHub Actions as the source before the first push.

If you fork the project under a different repository name, update the site URLs in [`public/robots.txt`](public/robots.txt) and [`public/sitemap.xml`](public/sitemap.xml); the Pages workflow takes the base path and origin from your repository's Pages settings. The build writes a copy of the application shell for every route listed in [`src/constants/routes.js`](src/constants/routes.js), so GitHub Pages answers each page, such as `/strongroom/tools/hash-generator`, with status 200. It also writes `dist/404.html`, which Pages serves with status 404 for any other path.

### Any static host

Run `npm run build` and upload `dist/`. Assets are content-hashed, so they can be cached indefinitely. The host must serve `<route>.html` for `/<route>` with status 200, serve `404.html` with status 404 for any other path, and send `X-Frame-Options: DENY`, because the policy in the page cannot block framing on its own.

### Express

Run `npm run build`, then `npm start`. The server serves `dist/`, applies `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Strict-Transport-Security`, and `Permissions-Policy`, and never processes user data.

## Security model

- All cryptography uses the Web Crypto API: AES-GCM 256-bit, PBKDF2-HMAC-SHA-256 at 600,000 iterations, and `crypto.getRandomValues` for every generated value.
- Secure Notes writes only ciphertext to `localStorage`. There is no IndexedDB, no cookie, and no sync. An exported backup is the encrypted envelope, not plaintext.
- The Content Security Policy in `index.html` allows scripts, styles, fonts, images, connections, forms, and the manifest only from the same origin. Styles also allow inline style attributes, which components use for CSS custom properties. A policy delivered by a meta tag cannot enforce `frame-ancestors`, so clickjacking protection comes from the `X-Frame-Options: DENY` header, which the Express server sends and a static host should send too.
- Fonts are self-hosted, and a page view makes no third-party request.
- The strength analyzer is a heuristic. It catches common weaknesses and cannot prove a password is safe. It reads characters, so it can overrate word-based phrases; phrases recognized as words from the EFF short wordlist are estimated by their words instead.
- Secure Notes has no recovery. A forgotten master password means the notes are gone.
- A service worker keeps a copy of the application files for offline use. It is written at build time from `scripts/sw.js`, handles only same-origin GET requests, asks the network first for pages so a new release is picked up, and never sees anything entered into a tool.
- Display and generator settings are stored unencrypted in `localStorage` under `strongroom_prefs_v1`. They hold choices such as the theme and the password length, never a value a tool generated or received. The one typed entry is a list of password symbols, reduced to punctuation.

Report vulnerabilities through the private channel described in [`SECURITY.md`](SECURITY.md). Do not open a public issue for a security problem.

## Privacy

Strongroom collects nothing. There is no account, no analytics, no telemetry, no crash reporting, and no third-party script. After it loads, the application makes no network request except to fetch its own files once for offline use.

The application is served by GitHub Pages, a third-party host whose own request logs are outside the application's control. The in-app [Privacy Policy](https://rezalabs.github.io/strongroom/privacy) and [Terms of Service](https://rezalabs.github.io/strongroom/terms) state the same position from inside the product.

## Development

Changes between versions are recorded in [`CHANGELOG.md`](CHANGELOG.md).

| Command                 | What it does                                   |
| ----------------------- | ---------------------------------------------- |
| `npm run dev`           | Start the Vite development server              |
| `npm run build`         | Build the production site into `dist/`         |
| `npm run preview`       | Serve the build locally on port 23742          |
| `npm start`             | Serve the build with the Express server        |
| `npm test`              | Run the Vitest suite once                      |
| `npm run test:watch`    | Run the suite in watch mode                    |
| `npm run test:coverage` | Run the suite with coverage                    |
| `npm run lint`          | Run ESLint and Stylelint                       |
| `npm run format`        | Format the source with Prettier                |
| `npm run format:check`  | Check formatting with Prettier                 |
| `npm run type-check`    | Type-check the source with TypeScript, no emit |
| `npm run knip`          | Report unused files, exports, and dependencies |

The suite runs against the real Web Crypto API. Tests live beside the code they cover, and every tool component has tests for rendering, its main path, and its failure or edge cases.

## Project structure

```text
src/components/tools  one component and one test file per tool
src/components/ui     shared controls: dial, dialog, choices, copy button, password field, toasts
src/constants         the tool list and the route list the build reads
src/contexts          the toast context
src/hooks             clipboard, toast, saved preferences, password draw, notes vault
src/lib               crypto, randomness, generators, notes schema, strength analysis, preferences, wordlists, config, base path
src/pages             How It Works, Privacy, Terms, and the page-not-found view
src/test              shared setup and the provider-wrapped render helper
public                boot script, manifest, icons and screenshot, robots.txt, sitemap.xml, third-party notices
scripts               offline worker template and the build step that fills it in
server.js             Express static server for self-hosting
```

## Development Process

This project is built by [RezaLabs](https://rezalabs.com) with heavy assistance from large language models. Architecture, implementation, tests, and documentation are drafted through iterative prompting, and RezaLabs reviews every change before it lands.

- RezaLabs reviews and approves every commit and every release. AI proposes changes, and RezaLabs accepts, rejects, or rewrites them.
- RezaLabs owns every result. A defect is a failure of review, and RezaLabs fixes it as its own.
- The goal is deliberate: to show what AI-assisted engineering produces when it is held to strict standards of correctness, testing, and documentation.

## Contributing

RezaLabs does not accept outside contributions to this project. Pull requests, issues, and discussions are turned off.

Report security vulnerabilities privately as described in [`SECURITY.md`](./SECURITY.md).

## Support

If this project saves you time, you can support its continued development on [Ko-fi](https://ko-fi.com/rezalabs).

## License

MIT License: see [`LICENSE`](./LICENSE).

Copyright (c) 2025-2026 RezaLabs
