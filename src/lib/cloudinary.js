import api from './api.js';

// Browser-side Cloudinary helper. The API secret never lives here — we ask the
// `cloudinary-sign` Edge Function for a short-lived signature, then upload the
// file DIRECTLY to Cloudinary with it. Delivery URLs are public, so building an
// optimized URL needs only the (public) cloud name.

// Cloud name is safe to expose; used to build f_auto,q_auto delivery URLs in the
// UI. Falls back to the secure_url stored on the image row when unset.
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';

// Ask the Edge Function for a signature scoped to this team/listing.
export async function getUploadSignature(listingId) {
  const { data } = await api.post('/cloudinary-sign', { listingId });
  return data; // { cloudName, apiKey, timestamp, folder, signature }
}

// Upload one file straight to Cloudinary using a signature from getUploadSignature.
// Returns Cloudinary's response: { public_id, secure_url, width, height, bytes, format, ... }.
export async function uploadToCloudinary(file, sig) {
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', sig.timestamp);
  form.append('signature', sig.signature);
  if (sig.folder) form.append('folder', sig.folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || `Cloudinary upload failed (${res.status})`);
  }
  return data;
}

// Optimized delivery URL for a stored public_id (f_auto = best format,
// q_auto = best quality/compression). Inserts the transform into a secure_url
// when the cloud name isn't configured client-side.
export function deliveryUrl(publicId, transforms = 'f_auto,q_auto') {
  if (!publicId) return null;
  if (CLOUD_NAME) {
    return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transforms}/${publicId}`;
  }
  return null;
}

// Given an image row, return the best displayable URL: an optimized transform of
// its public_id when possible, else the stored secure_url.
export function imageDisplayUrl(image) {
  return deliveryUrl(image?.cloudinary_public_id) || image?.secure_url || null;
}
