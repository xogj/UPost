// Shared Cloudinary helpers for Edge Functions. Runtime: Deno.
//
// The API secret lives ONLY here (server-side, as a Supabase secret) — it is
// never sent to the browser. Two responsibilities:
//   1. signParams() — mint the SHA-1 signature the browser needs to upload a
//      file directly to Cloudinary (so large files never transit a function).
//   2. deliveryUrl() — build a public, optimized (f_auto,q_auto) delivery URL
//      from a stored public_id. Delivery URLs are public, so publishing needs
//      no signing.

export type CloudinaryEnv = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

// Read Cloudinary config from function secrets. Returns null if not configured
// so callers can fall back to the legacy Supabase Storage path during rollout.
export function cloudinaryEnv(): CloudinaryEnv | null {
  const cloudName = Deno.env.get('CLOUDINARY_CLOUD_NAME');
  const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
  const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

// Cloudinary's signature: take the upload params (everything except `file`,
// `cloud_name`, `resource_type` and `api_key`), sort by key, join as
// `k=v&k=v`, append the API secret, and SHA-1 the result (hex).
// https://cloudinary.com/documentation/authentication_signatures
export async function signParams(
  params: Record<string, string | number>,
  apiSecret: string,
): Promise<string> {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  const bytes = new TextEncoder().encode(toSign + apiSecret);
  const digest = await crypto.subtle.digest('SHA-1', bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Public, transformed delivery URL for a stored asset. `f_auto` lets Cloudinary
// pick the best format per browser; `q_auto` picks the best quality/compression.
export function deliveryUrl(
  cloudName: string,
  publicId: string,
  transforms = 'f_auto,q_auto',
  resourceType = 'image',
): string {
  return `https://res.cloudinary.com/${cloudName}/${resourceType}/upload/${transforms}/${publicId}`;
}

// We tag Cloudinary references stored in image keys with this prefix so the
// publisher can tell them apart from legacy Supabase Storage object keys.
export const CLD_PREFIX = 'cld:';

export const isCloudinaryKey = (key: string) => key.startsWith(CLD_PREFIX);
export const publicIdFromKey = (key: string) =>
  isCloudinaryKey(key) ? key.slice(CLD_PREFIX.length) : key;
