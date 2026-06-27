// Supabase Edge Function — start a subscription via Stripe Checkout (hosted).
// Default verify_jwt = true. The browser sends { plan, interval }; we resolve a
// server-configured Price, ensure a Stripe customer for the team, and return a
// hosted Checkout URL to redirect to. A 14-day trial is attached (card up front).
//
// Deploy:  supabase functions deploy create-checkout-session

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { stripeClient, priceIdFor, PLAN_IDS, INTERVALS, TRIAL_DAYS } from '../_shared/stripe.ts';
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

  let plan: string, interval: string;
  try {
    ({ plan, interval } = await req.json());
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }
  if (!PLAN_IDS.includes(plan) || !INTERVALS.includes(interval)) {
    return json({ error: 'invalid plan or interval' }, 400);
  }
  const priceId = priceIdFor(plan, interval);
  if (!priceId) return json({ error: `no price configured for ${plan}/${interval}` }, 500);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // Authorize the caller and resolve their team + email.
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

  // Reuse the team's Stripe customer if we already have one; else create it and
  // remember the mapping (the webhook fills in the rest of the row later).
  const { data: existing } = await supabase
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('team_id', teamId)
    .maybeSingle();

  let customerId = existing?.stripe_customer_id ?? null;
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email ?? undefined,
      metadata: { team_id: teamId },
    });
    customerId = customer.id;
    await supabase
      .from('subscriptions')
      .upsert({ team_id: teamId, stripe_customer_id: customerId }, { onConflict: 'team_id' });
  }

  const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:3000';
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: {
      trial_period_days: TRIAL_DAYS,
      metadata: { team_id: teamId, plan, interval },
    },
    // Lets the webhook attribute the resulting subscription to the team too.
    metadata: { team_id: teamId, plan, interval },
    allow_promotion_codes: true,
    success_url: `${appUrl}/settings/billing?checkout=success`,
    cancel_url: `${appUrl}/settings/billing?checkout=cancel`,
  });

  return json({ url: session.url });
});
