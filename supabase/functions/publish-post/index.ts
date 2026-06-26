// Supabase Edge Function — social publishing (user-triggered, single entry).
// Runtime: Deno. Plain JavaScript, no types.
// Authorizes the caller, then delegates the actual publish to the shared core
// in ../_shared/publish.ts (also used by the cron dispatcher). Add a platform
// by adding an adapter to PUBLISHERS there — do not branch on platform here.
//
// Deploy:  supabase functions deploy publish-post

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { runPublish, scheduleEntryTeam } from '../_shared/publish.ts';
import { isUuid } from '../_shared/validate.ts';
import { corsHeaders } from '../_shared/cors.ts';

// Resolves the calling user's team from their JWT. Returns null when the caller
// is not an authenticated user (the public anon key is not a user JWT).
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

Deno.serve(async (req) => {
  const cors = corsHeaders(req, 'POST, OPTIONS');
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let scheduleEntryId;
  try {
    ({ scheduleEntryId } = await req.json());
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }
  if (!scheduleEntryId) return json({ error: 'scheduleEntryId required' }, 400);
  if (!isUuid(scheduleEntryId)) return json({ error: 'invalid scheduleEntryId' }, 400);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  );

  // Service-role client bypasses RLS, so authorize the caller here: only a
  // member of the owning team may publish this post.
  const callerTeam = await callerTeamId(supabase, req);
  if (!callerTeam) return json({ error: 'unauthorized' }, 401);

  const ownerTeam = await scheduleEntryTeam(supabase, scheduleEntryId);
  if (!ownerTeam) return json({ error: 'schedule entry not found' }, 404);
  if (ownerTeam !== callerTeam) return json({ error: 'forbidden' }, 403);

  // Server-side paywall: publishing is a paid feature, gated here rather than
  // trusting the browser. Mirrors team_is_entitled() in migration 0008. (The
  // cron dispatcher path is gated separately in dispatch-due-posts.)
  const { data: entitled, error: entErr } = await supabase.rpc('team_is_entitled', {
    p_team_id: callerTeam,
  });
  if (entErr) return json({ error: 'entitlement check failed' }, 500);
  if (!entitled) return json({ error: 'subscription required' }, 402);

  try {
    const externalId = await runPublish(supabase, scheduleEntryId);
    return json({ ok: true, externalId });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
});
