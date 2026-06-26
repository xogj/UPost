// Shared CORS helper for Edge Functions. Runtime: Deno.
//
// Replaces the wildcard `Access-Control-Allow-Origin: *` previously hardcoded in
// every function with an allowlist. The list comes from ALLOWED_ORIGINS
// (comma-separated) or falls back to APP_URL, then to http://localhost:3000 for
// local dev. The request's Origin is echoed back only when it matches an entry
// in the allowlist; otherwise the first allowed origin is returned so that a
// disallowed browser origin is blocked by the same-origin policy.
//
// Because the allowed origin now varies per request, responses also set
// `Vary: Origin` so shared caches don't serve one origin's CORS headers to
// another.

function allowedOrigins(): string[] {
  const raw =
    Deno.env.get('ALLOWED_ORIGINS') ||
    Deno.env.get('APP_URL') ||
    'http://localhost:3000';
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

// Build the CORS headers for a given request. `methods` is the value for
// Access-Control-Allow-Methods (defaults to the common POST/OPTIONS pair).
export function corsHeaders(
  req: Request,
  methods = 'POST, OPTIONS',
): Record<string, string> {
  const origins = allowedOrigins();
  const reqOrigin = req.headers.get('Origin') || '';
  const allowOrigin = origins.includes(reqOrigin) ? reqOrigin : origins[0];
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': methods,
    Vary: 'Origin',
  };
}
