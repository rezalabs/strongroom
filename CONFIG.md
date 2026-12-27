# Configuration

Strongroom is configured through environment variables and a single constants file. There are no undocumented switches.

## Environment Variables

| Variable           | Type   | Default | Description                                                                                     |
| ------------------ | ------ | ------- | ----------------------------------------------------------------------------------------------- |
| `BASE_URL`         | string | `/`     | Deployment base path passed to Vite at build time                                               |
| `VITE_SITE_ORIGIN` | string | empty   | Site origin, such as `https://example.com`, used for canonical links and the social preview URL |
| `PORT`             | number | `3000`  | Port for the Express production server                                                          |

Copy [`.env.example`](./.env.example) to `.env` to override the defaults locally. Vite reads `BASE_URL` and `VITE_SITE_ORIGIN` from the environment or `.env` during `npm run build`, and `npm start` reads `PORT` from the environment or `.env`.

`BASE_URL` is consumed by `vite.config.js` during `npm run build`. Set it to `/strongroom/` when deploying to a GitHub Pages project site; the GitHub Pages workflow takes it from the repository's Pages configuration.

`VITE_SITE_ORIGIN` is read by `src/lib/basePath.js` and `vite.config.js` at build time. When it is set, every canonical link is an absolute URL, which search engines resolve more reliably than a relative one, and the `og:url` tag in the document head names the deployed site. When it is empty, canonical links are paths that start with the base path and the `og:url` tag is left out.

`PORT` is read by `server.js` when running `npm start`. The Express server listens on this port and serves the built `dist/` directory with security headers. It serves each route's page and answers any other path with `404.html` and status 404.

## Cryptographic Parameters

The PBKDF2 settings live in [`src/lib/config.js`](./src/lib/config.js), and the other cryptographic parameters are set in the modules that use them:

| Parameter          | Value           | Where                                                                      | Purpose                                          |
| ------------------ | --------------- | -------------------------------------------------------------------------- | ------------------------------------------------ |
| PBKDF2 hash        | `"SHA-256"`     | `src/lib/config.js` (`ALGORITHM`)                                          | Hash algorithm for PBKDF2 key derivation         |
| PBKDF2 iterations  | `600000`        | `src/lib/config.js` (`STORE_ITERATIONS`)                                   | Work factor for encrypted storage and encryption |
| AES-GCM key length | 256 bits        | `src/lib/crypto.js`                                                        | Symmetric key derived from the passphrase        |
| AES-GCM IV         | 12 random bytes | `src/lib/crypto.js`                                                        | Fresh nonce for every encryption                 |
| Salt               | 16 random bytes | `src/hooks/useNotesVault.js` and `src/components/tools/EncryptionTool.jsx` | Fresh salt for every save or encryption          |

The iteration count follows OWASP's recommendation for PBKDF2-HMAC-SHA256. Reducing iterations improves performance at the cost of brute-force resistance. Increasing iterations strengthens security but adds latency when unlocking secure notes or encrypting text.

All random bytes come from the Web Crypto API. Generated values use `window.crypto.getRandomValues`, and UUID v4 tokens use `crypto.randomUUID` where available with a `getRandomValues` fallback. The EFF short wordlist, password character sets, and token length limits are user-facing generator settings rather than cryptographic parameters.
