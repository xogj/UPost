# Stripe — subscription billing

UPost sells three subscription tiers (**Creator / Studio / Team**, monthly +
annual) with a **14-day free trial** (card collected up front). Checkout and
billing management use **Stripe-hosted** pages, so the browser only ever
redirects to a Stripe URL — no card data or publishable key touches the app.

## Architecture

```
browser ──POST /create-checkout-session {plan,interval}──▶ Edge Function
   │   (resolves Price from STRIPE_PRICE_*; ensures a Stripe customer per team)
   │   ◀──── { url }   ── redirect ──▶  Stripe Checkout (hosted, 14-day trial)
   │
Stripe ──webhook──▶ /stripe-webhook (verify_jwt=false, signature-verified)
   │   checkout.session.completed / customer.subscription.*  ──▶  upsert `subscriptions`
   │
browser ──POST /create-portal-session──▶ Edge Function ── { url } ──▶ Customer Portal
```

The **`subscriptions`** table (one row per team, migration `0006_billing.sql`)
is written **only** by the webhook (service role); team members read it via RLS.
`team_is_entitled()` / `isEntitled()` gate paid features on `status`/period.

## Files

| Concern | File |
| --- | --- |
| Plan catalog (display) | `src/lib/plans.js` |
| Stripe helpers (Deno) | `supabase/functions/_shared/stripe.ts` |
| Start subscription | `supabase/functions/create-checkout-session/index.ts` |
| Manage/cancel | `supabase/functions/create-portal-session/index.ts` |
| Sync Stripe → DB | `supabase/functions/stripe-webhook/index.ts` |
| Browser helpers | `src/lib/billing.js` |
| Schema + RLS | `supabase/migrations/0006_billing.sql` |
| Product/price creation | `infra/stripe/create-products.mjs` |

Price IDs are **not** hardcoded: the browser sends `{ plan, interval }` and the
function maps it to `STRIPE_PRICE_<PLAN>_<INTERVAL>` (a secret), so a client can
never select an arbitrary price.

## Setup (test mode)

> ⚠️ Use **test-mode** keys (`sk_test_…`) for development. Live keys move real
> money. `create-products.mjs` refuses to run against `sk_live_…` unless forced.

1. **Keys** — Dashboard → Developers → API keys → copy the **test** secret key.
2. **Create products + prices:**
   ```bash
   STRIPE_SECRET_KEY=sk_test_… node --use-system-ca infra/stripe/create-products.mjs
   ```
   Paste the printed `STRIPE_PRICE_*` lines into `supabase/functions/.env`.
3. **Secrets** — add to `supabase/functions/.env`:
   ```
   STRIPE_SECRET_KEY=sk_test_…
   STRIPE_WEBHOOK_SECRET=whsec_…      # from step 5
   STRIPE_PRICE_CREATOR_MONTH=price_…  # …all six from step 2
   ```
   Push: `pwsh scripts/set-supabase-secrets.ps1`.
4. **Deploy functions:**
   ```bash
   supabase functions deploy create-checkout-session
   supabase functions deploy create-portal-session
   supabase functions deploy stripe-webhook
   npm run db:push          # applies 0006_billing.sql
   ```
5. **Webhook endpoint** — Dashboard → Developers → Webhooks → Add endpoint:
   - URL: `https://<project-ref>.functions.supabase.co/stripe-webhook`
   - Events: `checkout.session.completed`, `customer.subscription.created`,
     `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the **signing secret** (`whsec_…`) into `STRIPE_WEBHOOK_SECRET` and
     re-push secrets.
6. **Customer Portal** — Dashboard → Settings → Billing → Customer portal →
   activate (allow plan switching + cancellation).

## Local testing

```bash
stripe login
stripe listen --forward-to http://localhost:54321/functions/v1/stripe-webhook
# use the whsec_ it prints as STRIPE_WEBHOOK_SECRET for local serve
stripe trigger checkout.session.completed
```

Test card: `4242 4242 4242 4242`, any future expiry/CVC.
