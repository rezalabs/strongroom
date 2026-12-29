# AGENTS.md: Strongroom Project Guidelines

These are project-specific rules for AI assistants working on this codebase. They complement the global `AGENTS.md` defaults.

## Project Identity

**Strongroom** is a client-side security tools suite. The core principle: every operation runs locally in the browser. Zero cloud, zero tracking, zero data exfiltration. The non-negotiable constraint is that no security-sensitive data may ever touch a remote server.

## Architecture Constraints

- **All cryptographic operations use the Web Crypto API.** No third-party crypto libraries. The browser provides AES-GCM, PBKDF2, SHA-256 through `window.crypto.subtle`.
- **No remote storage.** Secure notes persist exclusively in `localStorage`. Never introduce IndexedDB, cookies, or any storage mechanism that might be synced or backed up without user awareness.
- **No analytics, no telemetry, no tracking of any kind.** If a feature requires a network request, it must be user-initiated and the data sent must be inspectable by the user.
- **Content Security Policy is strict.** The policy delivered by the meta tag in `index.html` blocks every external script, style, and font source. `style-src` also allows inline style attributes, which components use to pass CSS custom properties such as `--turn` and `--index`. Fonts are self-hosted through `@fontsource` packages imported in `src/main.jsx`; never load them from a CDN. Any change that requires loosening the CSP must be explicitly justified. `frame-ancestors` is deliberately absent from the meta policy because browsers ignore it there and log an error on every page load; clickjacking protection exists only where the server sends `X-Frame-Options`.
- **`localStorage` holds two entries.** `strongroom_notes_v1` is ciphertext. `strongroom_prefs_v1` holds display and generator settings in the clear, checked against the schema in `src/lib/preferences.js` on every read. Never add a generated value, a password, or typed text to it; the one exception is `customSymbols`, which `symbolsOnly` reduces to punctuation.
- **The service worker stores application files only.** `scripts/offlineWorker.js` writes `dist/sw.js` from the template `scripts/sw.js` with the file names of the build. It must keep ignoring other origins and anything but GET.
- **`public/boot.js` and `src/lib/display.js` resolve the theme and motion the same way.** The first runs before the first paint, where a module cannot, so the logic exists twice; `src/lib/preferences.test.js` fails when they disagree.
- **Server-side code is limited to static serving.** The Express server in `server.js` only serves built assets and applies security headers. It never processes user data.
- **Project `.js` files are ES modules.** `package.json` sets `"type": "module"`, so `server.js` and `vite.config.js` must use `import` and derive their directory from `fileURLToPath(import.meta.url)`; `require` and `__dirname` are unavailable. Only `postcss.config.cjs` uses CommonJS.

## Code Conventions

- **Files use `.jsx` extension for React components, `.js` for utilities.** TypeScript is configured for type checking only (`noEmit: true`). No `.tsx` files exist.
- **React components are function components with named exports.** Prefer `export function ComponentName()` over `export default`.
- **CSS uses Tailwind utilities plus the shared component classes in `src/index.css`.** No other CSS files. That file holds the color primitives, the semantic tokens in `@theme`, base styles, and component classes such as `.panel`, `.field`, and `.result`. Tailwind CSS v4 handles imports and vendor prefixing itself, so the PostCSS config contains only `@tailwindcss/postcss`; do not add `autoprefixer` or `postcss-import`.
- **One idea per device.** Color says which tool you are in: each tool owns one ink, set by `data-ink` and defined at the top of `src/index.css` with the color that is legible on it. The dial is the signature control and replaces every slider. Bolts appear only when something is locked. Do not reuse any of the three as decoration.
- **Each tool has its own engraving**, a drawing taken from what the tool does, in `src/lib/engravings.js`. A new tool needs a new drawing, not a variation of an existing one. The one on the hash tool is drawn from the digest; no engraving may ever be drawn from a password, token, or key.
- **Durations and easings come only from the motion tokens** in `:root`. Calm mode sets them to zero, so an animation that uses a literal duration ignores the user's choice. Animate `transform` and `opacity` only.
- **Buttons that are busy or unavailable use `aria-disabled`**, not `disabled`, so the keyboard focus stays where it was. The handler has to return early.
- **Colors come only from the semantic tokens.** `@theme` resets Tailwind's default palette with `--color-*: initial`, so utilities such as `bg-white` or `text-gray-500` generate nothing; use roles such as `bg-surface` and `text-ink-muted`.
- **The Encryption Tool clears its result whenever the text, mode, or passphrase changes.** A visible result always belongs to the fields above it.
- **The strength analyzer estimates recognized EFF short wordlist passphrases with `BITS_PER_WORD` and `numberBits` from `src/lib/passphrase.js`.** This keeps it consistent with the Passphrase Generator while the character-pattern estimate remains for everything else.
- **Tests live alongside source files** with `.test.jsx` or `.test.js` suffixes. Test setup is in `src/test/setup.js`.
- **Use `lucide-react` for icons.** The only drawn SVG components are the identity elements `Mark`, `Dial`, and `Engraving`, and the strength gauge.
- **State management is local.** Use React hooks. No Redux, Zustand, or other global state libraries.
- **Clipboard operations use the `useClipboard` hook.** Never call `navigator.clipboard` directly.
- **Toast notifications use the `useToast` hook.** Never create ad-hoc notification UI.
- **Questions use the `Dialog` component.** Never call `window.prompt`, `window.confirm`, or `window.alert`; a prompt shows a master password in the clear.
- **Icon-only buttons need an accessible name.** Use `aria-label`, or a `title` attribute, which also supplies one; a bare icon does not.
- **Markdown uses inline links, not reference-style definitions:** Prettier removes blank lines between consecutive definitions while the PI-WRAP lint rule flags them as hard-wrapped prose, so the two checks conflict on reference definitions.

## Testing Standards

- **Every tool component must have tests.** At minimum, test: rendering without errors, the core happy path, and the primary error case where the tool has one.
- **Cryptographic utilities must have tests** verifying round-trip encrypt/decrypt and error handling for incorrect passwords.
- **Never replace `crypto.subtle` in tests.** The suite runs against the real Web Crypto API, and `src/test/setup.js` fails hard when it is unavailable. A single method may be spied on to force a failure or an ordering, as `HashGenerator.test.jsx` does with `subtle.digest`.
- **Render components with `renderWithProviders`** from `src/test/renderWithProviders.jsx`; it supplies the router, Helmet, and toast contexts every tool depends on. `src/test/setup.js` also supplies `showModal` and `close` for dialogs, which jsdom does not implement.
- **Run tests with `npm test`** (Vitest run). Use `npm run test:watch` during development.
- **ESLint runs the flat configuration in `eslint.config.js`.** It stays on 9.39.5, which npm has deprecated, because `eslint-plugin-react` supports only up to ESLint 9; move to ESLint 10 when that plugin ships support.
- **Supported Node.js versions are 22.12+, 24, and 26.** Node.js 20 and 25 are end-of-life, and CI runs all three supported lines.
- **`jsdom` stays on 28.1.x.** It is the newest line that supports the declared Node.js 22.12 floor; jsdom 29 requires Node.js 22.13, and jsdom 30 and later require Node.js 22.22.2, 24.15.0, or 26.0.0 or newer.
- **`npm run knip` runs in production mode.** Its `entry` and `project` patterns end with `!` so knip analyzes the shipped files; without the marker it reports `lucide-react`, `react-helmet-async`, and `react-router-dom` as unused even though the app imports them. `src/constants/routes.js` sits in knip's `ignore` list because only `vite.config.js` and tests import it, and production mode does not follow imports from config files.
- **`@vitest/coverage-v8` peer-depends on the exact `vitest` version**, so raise both together.
- **Coverage runs with `npm run test:coverage`.**

## Security Auditing

When reviewing any change, verify:

1. Does this change introduce a network request? If yes, what data is sent and why?
2. Does this change touch the CSP header? If yes, is the relaxation justified?
3. Does this change modify cryptographic parameters? If yes, are the new values documented in CONFIG.md?
4. Does this change add a new storage mechanism? If yes, is the data encrypted before persistence?
5. Does this change introduce any dependency that phones home, collects analytics, or loads remote code?

## Deployment

- **GitHub Pages** deploys from the `main` branch through `.github/workflows/pages.yml`, which calls `ci.yml` and deploys the built site only when CI passes. The repository's Pages source must be GitHub Actions (`build_type=workflow`). The workflow reads `base_path` and `origin` from the Pages configuration and passes them to the build as `BASE_URL` and `VITE_SITE_ORIGIN`.
- **The build writes a copy of the application shell for every path in `src/constants/routes.js`**, such as `dist/how-it-works.html` and `dist/tools/hash-generator.html`. GitHub Pages answers a path that has no file with status 404 even when the router could render it, and it maps `/how-it-works` to `how-it-works.html` with status 200. The build also writes `dist/404.html`, which Pages serves with status 404 for every other path, and the router renders its page-not-found view there. A new page needs its path in `routes.js` and `public/sitemap.xml`, and the tests fail when the router, the route list, and the sitemap disagree.
- **Canonical links are absolute when `VITE_SITE_ORIGIN` is set at build time** and base-prefixed paths otherwise. Build them with `canonicalUrl` from `src/lib/basePath.js`, never with `withBase` alone.
- **`index.html` carries a `__SITE_URL__` placeholder in its `og:url` tag.** The `socialMeta` plugin in `vite.config.js` replaces it with the build's origin and base path, and removes the tag when the build declares no `VITE_SITE_ORIGIN`.
- **Git Bash rewrites a leading-slash argument such as `--base /strongroom/` into a Windows path.** Prefix the command with `MSYS_NO_PATHCONV=1` when testing the base path locally.
- **Express server** is available as an alternative deployment via `npm start`. The `PORT` environment variable controls the port, and `npm start` reads it from `.env` when that file exists. It serves each route's file without the `.html` extension and answers any other path with `dist/404.html` and status 404.
- **A stopped `npm start`, `vite`, or `vite preview` can leave an orphan `node` process holding the port on Windows.** Check `netstat -ano | grep :PORT` and kill it by PID before restarting, because the orphan keeps serving the previous build.
- **Build output** is `dist/`. Vite handles bundling, minification, and asset hashing.
