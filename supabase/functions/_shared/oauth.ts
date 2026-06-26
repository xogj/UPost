// Shared OAuth helpers for the social-connect flow. Runtime: Deno.
//
// The OAuth `state` round-trips through Meta's servers, so it must be tamper-
// proof: we pack { userId, platform, exp } and sign it with HMAC-SHA256 using
// OAUTH_STATE_SECRET (any server-only secret works; the caller passes it in).
// The callback verifies the signature and expiry before trusting the user id.

const enc = new TextEncoder();

function b64urlEncode(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str) {
  const pad = str.length % 4 ? '='.repeat(4 - (str.length % 4)) : '';
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

// Returns a signed, URL-safe state string. ttlSeconds bounds how long the
// in-flight authorization may take.
export async function signState(secret, payload, ttlSeconds = 600) {
  const body = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const data = b64urlEncode(enc.encode(JSON.stringify(body)));
  const key = await hmacKey(secret);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
  return `${data}.${b64urlEncode(sig)}`;
}

// Verifies signature + expiry; returns the payload or throws.
export async function verifyState(secret, state) {
  const [data, sig] = String(state || '').split('.');
  if (!data || !sig) throw new Error('malformed state');
  const key = await hmacKey(secret);
  const ok = await crypto.subtle.verify('HMAC', key, b64urlDecode(sig), enc.encode(data));
  if (!ok) throw new Error('bad state signature');
  const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(data)));
  if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('state expired');
  }
  return payload;
}
