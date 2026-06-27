// Supabase Edge Function — image processing (enhancement pipeline seam).
// Runtime: Deno. Plain JavaScript, no types.
//
// Real enhancement (auto-crop, brighten, brand overlay) belongs here. This is
// the wired-up seam: it advances a listing's freshly-uploaded images from
// 'uploaded' to 'ready' so the rest of the product (the "X of Y ready" meter,
// generate-content's image selection, publishing) works end-to-end. Swap the
// passthrough below for a call to an image service without changing callers.
//
// Deploy:  supabase functions deploy process-images

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { isUuid } from '../_shared/validate.ts';
import { corsHeaders } from '../_shared/cors.ts';

async function callerTeamId(supabase, req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const {
    data: { user } = {},
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('team_id')
    .eq('id', user.id)
    .maybeSingle();
  return profile?.team_id ?? null;
}

// Placeholder "enhancement": treat the original as the edited asset and mark
// the image ready. Replace with a real pipeline (download original → process →
// upload edited_key → set dimensions) when available.
async function enhance(image) {
  return { edited_key: image.original_key, status: 'ready', error: null };
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req, 'POST, OPTIONS');
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let listingId;
  try {
    ({ listingId } = await req.json());
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }
  if (!listingId) return json({ error: 'listingId required' }, 400);
  if (!isUuid(listingId)) return json({ error: 'invalid listingId' }, 400);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  );

  // Service-role client bypasses RLS, so authorize the caller: only a member of
  // the listing's team may process its images.
  const teamId = await callerTeamId(supabase, req);
  if (!teamId) return json({ error: 'unauthorized' }, 401);

  const { data: listing } = await supabase
    .from('listings')
    .select('team_id')
    .eq('id', listingId)
    .maybeSingle();
  if (!listing) return json({ error: 'listing not found' }, 404);
  if (listing.team_id !== teamId) return json({ error: 'forbidden' }, 403);

  const { data: pending, error } = await supabase
    .from('images')
    .select('*')
    .eq('listing_id', listingId)
    .in('status', ['uploaded', 'processing']);
  if (error) return json({ error: error.message }, 500);

  let processed = 0;
  for (const image of pending ?? []) {
    try {
      const patch = await enhance(image);
      await supabase.from('images').update(patch).eq('id', image.id);
      processed += 1;
    } catch (e) {
      await supabase.from('images').update({ status: 'failed', error: e.message }).eq('id', image.id);
    }
  }

  return json({ processed, total: pending?.length ?? 0 });
});
