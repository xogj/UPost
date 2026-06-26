// Supabase Edge Function — open the Stripe Customer Portal (manage/cancel/
// update payment). Default verify_jwt = true. Returns a hosted portal URL.
//
// Deploy:  supabase functions deploy create-portal-session

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { stripeClient } from '../_shared/stripe.ts';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  const cors = corsHeaders(req, 'POST, OPTIONS');
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const stripe = stripeClient();
  if (!stripe) return json({ error: 'Stripe is not configured' }, 500);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const { data: { user } = {} } = await supabase.auth.getUser(token);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const { data: profile } = await supabase
    .from('profiles')
    .select('team_id')
    .eq('id', user.id)
    .maybeSingle();
  const teamId = profile?.team_id;
  if (!teamId) return json({ error: 'no team for user' }, 401);

  const { data: sub } = await supabase
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('team_id', teamId)
    .maybeSingle();
  if (!sub?.stripe_customer_id) {
    return json({ error: 'no billing account yet — subscribe first' }, 400);
  }

  const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:3000';
  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripe_customer_id,
    return_url: `${appUrl}/settings/billing`,
  });

  return json({ url: session.url });
});
