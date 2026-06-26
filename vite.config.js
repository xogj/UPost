import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// Security headers mirrored from public/_headers (the production source of truth
// for static hosts). Applied to the dev and preview servers so local behaviour
// matches production and the headers stay verifiable via `npm run preview`.
const securityHeaders = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob: https://res.cloudinary.com; font-src 'self' data:; " +
    "connect-src 'self' https: wss:; frame-ancestors 'none'; base-uri 'self'; " +
    "form-action 'self' https://checkout.stripe.com https://billing.stripe.com; object-src 'none'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// Vite plugin: send the security headers on every dev/preview response.
function securityHeadersPlugin() {
  const apply = (server) => {
    server.middlewares.use((_req, res, next) => {
      for (const [k, v] of Object.entries(securityHeaders)) res.setHeader(k, v);
      next();
    });
  };
  return {
    name: 'security-headers',
    configureServer: apply,
    configurePreviewServer: apply,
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
