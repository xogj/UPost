// Shared Stripe helpers for Edge Functions. Runtime: Deno.
//
// The secret key lives only in function secrets. Price IDs are also kept in
// secrets (STRIPE_PRICE_<PLAN>_<INTERVAL>) so the browser sends only a
// { plan, interval } pair and can never select an arbitrary price.

import Stripe from 'npm:stripe@^17';

// Build a Stripe client configured for the Deno/fetch runtime. Returns null if
// the key isn't set (lets callers return a clean 500 instead of throwing).
export function stripeClient(): Stripe | null {
  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) return null;
  return new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
  });
}

// Webhook signature verification needs an async (SubtleCrypto) provider in Deno.
export const cryptoProvider = Stripe.createSubtleCryptoProvider();

export const PLAN_IDS = ['creator', 'studio', 'team'];
export const INTERVALS = ['month', 'year'];

// 14-day free trial, card collected up front (matches src/lib/plans.js TRIAL_DAYS).
export const TRIAL_DAYS = Number(Deno.env.get('STRIPE_TRIAL_DAYS') ?? '14');

// Resolve { plan, interval } → a server-configured Stripe Price ID.
export function priceIdFor(plan: string, interval: string): string | null {
  if (!PLAN_IDS.includes(plan) || !INTERVALS.includes(interval)) return null;
  const suffix = interval === 'year' ? 'YEAR' : 'MONTH';
  return Deno.env.get(`STRIPE_PRICE_${plan.toUpperCase()}_${suffix}`) ?? null;
}

// Map a Stripe Subscription object to a `subscriptions` table row.
export function subscriptionToRow(sub: Stripe.Subscription) {
  const item = sub.items?.data?.[0];
  const meta = sub.metadata ?? {};
  return {
    team_id: meta.team_id,
    stripe_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer?.id,
    stripe_subscription_id: sub.id,
    status: sub.status,
    plan: meta.plan ?? null,
    price_id: item?.price?.id ?? null,
    interval: item?.price?.recurring?.interval ?? meta.interval ?? null,
    current_period_end: sub.current_period_end
      ? new Date(sub.current_period_end * 1000).toISOString()
      : null,
    cancel_at_period_end: !!sub.cancel_at_period_end,
    trial_end: sub.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}
