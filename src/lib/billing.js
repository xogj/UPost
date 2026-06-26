import api from './api.js';
import { supabase } from './supabase.js';

// Billing helpers. Hosted Checkout/Portal: the Edge Functions return a Stripe
// URL and we just redirect — no Stripe.js or publishable key needed client-side.

// Start a subscription. Sends only { plan, interval }; the server maps it to a
// configured Price. Redirects to Stripe Checkout on success.
export async function startCheckout(plan, interval = 'month') {
  const { data } = await api.post('/create-checkout-session', { plan, interval });
  if (data?.url) window.location.href = data.url;
  return data;
}

// Open the Stripe Customer Portal (manage payment method, cancel, switch plan).
export async function openBillingPortal() {
  const { data } = await api.post('/create-portal-session', {});
  if (data?.url) window.location.href = data.url;
  return data;
}

// The current team's subscription row (RLS returns only the caller's team).
export async function getSubscription() {
  const { data, error } = await supabase.from('subscriptions').select('*').maybeSingle();
  if (error) throw error;
  return data;
}

// Mirror of the DB team_is_entitled() check, for gating UI.
export function isEntitled(sub) {
  if (!sub) return false;
  if (sub.status === 'trialing') return true;
  if (sub.status === 'active') {
    return !sub.current_period_end || new Date(sub.current_period_end) > new Date();
  }
  return false;
}
