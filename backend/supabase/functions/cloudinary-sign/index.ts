// Supabase Edge Function — mint a Cloudinary upload signature.
// Runtime: Deno. Default verify_jwt = true (user-invoked), so the platform has
// already validated the JWT; we additionally resolve the caller's team and
// scope the upload folder to it.
//
// The browser asks for a signature, then uploads the file DIRECTLY to
// Cloudinary with it (the file never passes through this function). Keeps the
// API secret server-side and large uploads off the function.
//
// Deploy:  supabase functions deploy cloudinary-sign

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { cloudinaryEnv, signParams } from '../_shared/cloudinary.ts';
import { isUuid } from '../_shared/validate.ts';
import { corsHeaders } from '../_shared/cors.ts';

async function callerTeamId(supabase, req: Request): Promise<string | null> {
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

Deno.serve(async (req) => {
  const cors = corsHeaders(req, 'POST, OPTIONS');
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const cld = cloudinaryEnv();
  if (!cld) return json({ error: 'Cloudinary is not configured' }, 500);

  let listingId: string | undefined;
  try {
    ({ listingId } = await req.json());
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // Service-role client bypasses RLS, so authorize the caller and scope the
  // upload folder to their team (and listing, when provided).
  const teamId = await callerTeamId(supabase, req);
  if (!teamId) return json({ error: 'unauthorized' }, 401);

  if (listingId !== undefined && !isUuid(listingId)) {
    return json({ error: 'invalid listingId' }, 400);
  }

  if (listingId) {
    const { data: listing } = await supabase
      .from('listings')
      .select('team_id')
      .eq('id', listingId)
      .maybeSingle();
    if (!listing) return json({ error: 'listing not found' }, 404);
    if (listing.team_id !== teamId) return json({ error: 'forbidden' }, 403);
  }

  // Folder keeps each team's (and listing's) media partitioned in Cloudinary.
  const folder = listingId ? `upost/${teamId}/${listingId}` : `upost/${teamId}`;
  const timestamp = Math.round(Date.now() / 1000);

  // Only params sent to Cloudinary (besides file/api_key/cloud_name) are signed.
  const signature = await signParams({ folder, timestamp }, cld.apiSecret);

  return json({
    cloudName: cld.cloudName,
    apiKey: cld.apiKey,
    timestamp,
    folder,
    signature,
  });
});
