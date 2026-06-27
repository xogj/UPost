import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Security headers mirrored from public/_headers (the production source of truth
// for static hosts). Applied to the dev and preview servers so local behaviour
// matches production and the headers stay verifiable via `npm run preview`.
const securityHeaders = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "img-src 'self' data: blob: https://res.cloudinary.com; font-src 'self' data: https://fonts.gstatic.com; " +
    "connect-src 'self' https: wss:; frame-ancestors 'none'; base-uri 'self'; " +
    "form-action 'self' https://checkout.stripe.com https://billing.stripe.com; object-src 'none'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Dev-only variant: Vite's dev server injects an inline module script (the
// React Fast Refresh preamble) and uses eval-based source maps, which the strict
// production `script-src 'self'` blocks — resulting in a blank screen. Relax just
// script-src for the dev server. `preview` serves the built bundle (no inline
// scripts) so it keeps the strict, production-matching CSP.
const devSecurityHeaders = {
  ...securityHeaders,
  'Content-Security-Policy': securityHeaders['Content-Security-Policy'].replace(
    "script-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  ),
};

// Vite plugin: send the security headers on every dev/preview response.
function securityHeadersPlugin() {
  const apply = (headers) => (server) => {
    server.middlewares.use((_req, res, next) => {
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
      next();
    });
  };
  return {
    name: 'security-headers',
    configureServer: apply(devSecurityHeaders),
    configurePreviewServer: apply(securityHeaders),
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), securityHeadersPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3000,
  },
});
