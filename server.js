import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const distDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist');

const app = express();
app.disable('x-powered-by');
const PORT = process.env.PORT || 3000;

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), interest-cohort=()'
  );
  next();
});

// Serve static files from the build output directory (dist). The `html`
// extension maps /how-it-works to how-it-works.html, as GitHub Pages does.
app.use(express.static(distDir, { extensions: ['html'] }));

// Any other path is a missing page: send the application shell, which renders
// the page-not-found view, with status 404 so crawlers do not index it.
app.get('*', (_req, res) => {
  res.status(404).sendFile(path.join(distDir, '404.html'));
});

// Start the server
app.listen(PORT, () => {
  console.log(`🔐 Strongroom running on http://localhost:${PORT}`);
  console.log(`📱 Visit the app in your browser`);
});
