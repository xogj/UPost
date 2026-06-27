import { supabase } from './supabase.js';
import api from './api.js';
import { getUploadSignature, uploadToCloudinary } from './cloudinary.js';

// Data access for listings. Reads/writes go straight through the Supabase
// client (RLS enforces team scoping). Slow/AI work is triggered via Edge
// Functions called with Axios.

// Cloudinary references stored in image keys carry this prefix so the publisher
// can tell them apart from legacy Supabase Storage object keys. Keep in sync
// with supabase/functions/_shared/cloudinary.ts (CLD_PREFIX).
const CLD_PREFIX = 'cld:';

export async function getListings() {
  const { data, error } = await supabase
    .from('listings')
    .select('*, images(id,status), posts(id,status)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function getListing(id) {
  const { data, error } = await supabase
    .from('listings')
    .select('*, images(*), posts(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

// `input` is already normalized by the caller (price in cents, numeric beds
// etc.). team_id is set automatically by the DB default? No — listings.team_id
// has no default, so we attach the caller's team here.
export async function createListing(input) {
  const teamId = await currentTeamId();
  const { data, error } = await supabase
    .from('listings')
    .insert({ ...input, team_id: teamId })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateListing(id, patch) {
  const { data, error } = await supabase
    .from('listings')
    .update(patch)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteListing(id) {
  const { error } = await supabase.from('listings').delete().eq('id', id);
  if (error) throw error;
}

// Resolve the signed-in user's team id (RLS needs it on insert).
export async function currentTeamId() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Not signed in');
  const { data, error } = await supabase
    .from('profiles')
    .select('team_id')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.team_id) {
    throw new Error('Your account is missing a team. Sign out and back in to finish setup.');
  }
  return data.team_id;
}

// ---- Images / Cloudinary -------------------------------------------------

// Upload one file directly to Cloudinary (the Edge Function signs the request;
// the file never transits a function), then insert an `images` row pointing at
// it. We tag `original_key` with the `cld:` prefix so the publisher can build a
// public delivery URL from it; the untagged public_id and secure_url are also
// stored for the UI. The enhancement pipeline later sets edited_key/status.
// Returns the new images row.
export async function uploadListingImage(listingId, file) {
  const sig = await getUploadSignature(listingId);
  const result = await uploadToCloudinary(file, sig);

  const { data, error } = await supabase
    .from('images')
    .insert({
      listing_id: listingId,
      original_key: `${CLD_PREFIX}${result.public_id}`,
      cloudinary_public_id: result.public_id,
      secure_url: result.secure_url,
      width: result.width ?? null,
      height: result.height ?? null,
      status: 'uploaded',
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function uploadListingImages(listingId, files) {
  const rows = [];
  for (const file of files) {
    rows.push(await uploadListingImage(listingId, file));
  }
  return rows;
}

// ---- AI / publishing (Edge Functions) ------------------------------------

// Kick off caption/creative generation for a listing (Edge Function).
export async function generateContent(listingId) {
  const { data } = await api.post('/generate-content', { listingId });
  return data;
}

// Run the enhancement pipeline for a listing's pending images (Edge Function).
// Advances 'uploaded' images to 'ready'. Best-effort: failures here shouldn't
// block the upload UX, so callers may ignore rejections.
export async function processImages(listingId) {
  const { data } = await api.post('/process-images', { listingId });
  return data;
}
