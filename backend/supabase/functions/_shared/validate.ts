// Shared input-validation helpers for Edge Functions. Runtime: Deno.
//
// Without these checks a non-UUID value passed to a .eq('id', value) query
// causes a PostgreSQL type-cast error whose message is forwarded to the caller,
// leaking internal query structure. Validate early and return a generic 400.

// RFC 4122 UUID (versions 1–5). Deno/V8 regex is case-insensitive with the /i flag.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}
