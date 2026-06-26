// Plan catalog — the single source of truth for billing tiers shown in the UI.
//
// IMPORTANT: prices here are for DISPLAY only. The actual amount charged is set
// by the Stripe Price object; checkout sends { plan, interval } and the
// create-checkout-session function resolves it to a server-configured Price ID
// (STRIPE_PRICE_<PLAN>_<INTERVAL>), so the browser can never pick an arbitrary
// price. Keep these display numbers in sync with the Stripe Prices we create.
//
// Edit freely — adjust prices/features/limits to taste before we create the
// Stripe products.

export const TRIAL_DAYS = 14;

// Order matters: rendered left→right in the pricing grid.
export const PLANS = [
  {
    id: 'creator',
    name: 'Creator',
    blurb: 'For the solo agent getting started.',
    monthly: 29,
    annual: 290, // ~2 months free vs monthly
    popular: false,
    limits: { listings: 5, postsPerMonth: 30, socialAccounts: 1 },
    features: [
      '5 active listings',
      '30 auto-posts / month',
      '1 connected channel',
      'AI captions & creatives',
    ],
  },
  {
    id: 'studio',
    name: 'Studio',
    blurb: 'For the busy agent posting everywhere.',
    monthly: 79,
    annual: 790,
    popular: true,
    limits: { listings: 25, postsPerMonth: 200, socialAccounts: 4 },
    features: [
      '25 active listings',
      '200 auto-posts / month',
      '4 connected channels',
      'Brand overlays & scheduling',
      'Priority caption generation',
    ],
  },
  {
    id: 'team',
    name: 'Team',
    blurb: 'For brokerages and multi-agent teams.',
    monthly: 199,
    annual: 1990,
    popular: false,
    limits: { listings: null, postsPerMonth: null, socialAccounts: null }, // null = unlimited
    features: [
      'Unlimited listings',
      'Unlimited auto-posts',
      'Unlimited channels',
      'Multiple seats',
      'Everything in Studio',
    ],
  },
];

export const PLAN_IDS = PLANS.map((p) => p.id);
export const planById = (id) => PLANS.find((p) => p.id === id) || null;

// Display price for a plan + interval ('month' | 'year').
export function displayPrice(plan, interval) {
  const amount = interval === 'year' ? plan.annual : plan.monthly;
  return interval === 'year' ? { amount, suffix: '/yr' } : { amount, suffix: '/mo' };
}
