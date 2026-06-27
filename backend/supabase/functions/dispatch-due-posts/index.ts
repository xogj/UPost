// Supabase Edge Function — scheduled-post dispatcher.
// Runtime: Deno. Plain JavaScript, no types.
// Finds schedule_entries that are due (status 'scheduled', scheduled_at <= now)
// and publishes each via the shared core. Meant to be invoked on a cron (see
// migration 0004_dispatch_cron.sql) — not by end users — so it authorizes with
// a shared CRON_SECRET instead of a user JWT.
//
// Deploy:  supabase functions deploy dispatch-due-posts --no-verify-jwt
// Secret:  supabase secrets set CRON_SECRET=...

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { runPublish } from '../_shared/publish.ts';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// How many due entries to publish per invocation (keeps a minutely run bounded).
const BATCH = Number(Deno.env.get('DISPATCH_BATCH') ?? '25');

// Constant-time string comparison using HMAC-SHA-256 to prevent timing attacks.
// A naive `a !== b` comparison leaks secret length and characters via HTTP
// response timing. We HMAC both strings with a random per-request key and XOR
// the digests: the key randomises the output so timing reveals nothing to the
// caller, and the XOR loop runs for exactly 32 bytes regardless of content.
async function timingSafeEqual(a, b) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const [sigA, sigB] = await Promise.all([
    crypto.subtle.sign('HMAC', key, enc.encode(a ?? '')),
    crypto.subtle.sign('HMAC', key, enc.encode(b ?? '')),
  ]);
  const ba = new Uint8Array(sigA);
  const bb = new Uint8Array(sigB);
  let diff = 0;
  for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  // Authorize the cron caller. Reject unless the shared secret matches.
  // Use constant-time comparison to prevent timing side-channel disclosure.
  const secret = Deno.env.get('CRON_SECRET');
  const provided = req.headers.get('x-cron-secret');
  if (!secret || !provided || !(await timingSafeEqual(provided, secret))) {
    return json({ error: 'unauthorized' }, 401);
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  );

  const nowIso = new Date().toISOString();
  const { data: due, error } = await supabase
    .from('schedule_entries')
    .select('id')
    .eq('status', 'scheduled')
    .lte('scheduled_at', nowIso)
    .order('scheduled_at', { ascending: true })
    .limit(BATCH);
  if (error) return json({ error: error.message }, 500);

  const results = [];
  for (const entry of due ?? []) {
    try {
      const externalId = await runPublish(supabase, entry.id);
      results.push({ id: entry.id, ok: true, externalId });
    } catch (e) {
      // runPublish already marked the entry 'failed'; record and continue.
      results.push({ id: entry.id, ok: false, error: e.message });
    }
  }

  const published = results.filter((r) => r.ok).length;
  return json({ checked: due?.length ?? 0, published, failed: results.length - published, results });
});
