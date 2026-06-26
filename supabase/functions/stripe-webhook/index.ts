// Supabase Edge Function — Stripe webhook. The SOURCE OF TRUTH that syncs Stripe
// subscription state into the `subscriptions` table. verify_jwt = false (Stripe
// signs requests; we verify the signature ourselves). Runs as service role.
//
// Configure in Stripe (or scripts/setup): endpoint
//   https://<project-ref>.functions.supabase.co/stripe-webhook
// subscribed to checkout.session.completed and customer.subscription.*.
//
// Deploy:  supabase functions deploy stripe-webhook

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { stripeClient, cryptoProvider, subscriptionToRow } from '../_shared/stripe.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const stripe = stripeClient();
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  if (!stripe || !webhookSecret) return json({ error: 'Stripe is not configured' }, 500);

  const signature = req.headers.get('stripe-signature');
  if (!signature) return json({ error: 'missing signature' }, 400);

  // Verify the signature against the raw body (async crypto provider for Deno).
  const body = await req.text();
  let event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret,
      undefined,
      cryptoProvider,
    );
  } catch (e) {
    return json({ error: `signature verification failed: ${e.message}` }, 400);
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  // Upsert the subscriptions row from a Stripe Subscription object.
  async function syncSubscription(subscriptionId: string) {
    const sub = await stripe.subscriptions.retrieve(subscriptionId);
    const row = subscriptionToRow(sub);
    if (!row.team_id) return; // can't attribute without the team_id metadata
    await supabase.from('subscriptions').upsert(row, { onConflict: 'team_id' });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.subscription) {
          await syncSubscription(
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription.id,
          );
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        const row = subscriptionToRow(sub);
        if (row.team_id) await supabase.from('subscriptions').upsert(row, { onConflict: 'team_id' });
        break;
      }
      default:
        // Ignore unsubscribed event types.
        break;
    }
  } catch (e) {
    // Returning 500 makes Stripe retry; log-friendly message in the body.
    return json({ error: `handler failed: ${e.message}` }, 500);
  }

  return json({ received: true });
});
