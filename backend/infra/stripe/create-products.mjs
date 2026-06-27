#!/usr/bin/env node
// Create the UPost Stripe Products + Prices (Creator/Studio/Team × month/year)
// and print the STRIPE_PRICE_* env lines to paste into supabase/functions/.env
// (paths in backend/ are relative to the backend/ directory).
//
// Idempotency: products are looked up by metadata.upost_plan; re-running reuses
// the product and only adds prices that don't already exist for that interval.
//
// SAFETY: refuses to run against a live key unless CONFIRM_LIVE=1 is set.
//
// Usage:
//   STRIPE_SECRET_KEY=sk_test_… node --use-system-ca infra/stripe/create-products.mjs

const KEY = process.env.STRIPE_SECRET_KEY;
if (!KEY) {
  console.error('Set STRIPE_SECRET_KEY (use a TEST key, sk_test_…).');
  process.exit(1);
}
if (KEY.startsWith('sk_live_') && process.env.CONFIRM_LIVE !== '1') {
  console.error('Refusing to run against a LIVE key. Use sk_test_…, or set CONFIRM_LIVE=1 to override.');
  process.exit(1);
}

// Mirror of src/lib/plans.js (USD). Keep in sync.
const PLANS = [
  { id: 'creator', name: 'UPost Creator', monthly: 29, annual: 290 },
  { id: 'studio', name: 'UPost Studio', monthly: 79, annual: 790 },
  { id: 'team', name: 'UPost Team', monthly: 199, annual: 1990 },
];

const api = async (path, method = 'GET', form) => {
  const res = await fetch('https://api.stripe.com/v1/' + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + KEY,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: form ? new URLSearchParams(form) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`${path}: ${data.error?.message || res.status}`);
  return data;
};

async function findProduct(planId) {
  const r = await api(`products/search?query=${encodeURIComponent(`metadata['upost_plan']:'${planId}'`)}`);
  return r.data?.[0] ?? null;
}

async function ensurePrice(productId, interval, amount) {
  // Reuse an existing recurring price for this interval if present.
  const r = await api(`prices?product=${productId}&active=true&limit=100`);
  const found = (r.data ?? []).find((p) => p.recurring?.interval === interval);
  if (found) return found.id;
  const created = await api('prices', 'POST', {
    product: productId,
    currency: 'usd',
    unit_amount: String(amount * 100),
    'recurring[interval]': interval,
  });
  return created.id;
}

const out = [];
for (const plan of PLANS) {
  let product = await findProduct(plan.id);
  if (!product) {
    product = await api('products', 'POST', {
      name: plan.name,
      'metadata[upost_plan]': plan.id,
    });
    console.error(`created product ${plan.id} (${product.id})`);
  } else {
    console.error(`reusing product ${plan.id} (${product.id})`);
  }
  const month = await ensurePrice(product.id, 'month', plan.monthly);
  const year = await ensurePrice(product.id, 'year', plan.annual);
  out.push(`STRIPE_PRICE_${plan.id.toUpperCase()}_MONTH=${month}`);
  out.push(`STRIPE_PRICE_${plan.id.toUpperCase()}_YEAR=${year}`);
}

console.error('\n--- paste into supabase/functions/.env ---');
console.log(out.join('\n'));
