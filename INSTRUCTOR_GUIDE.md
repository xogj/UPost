# UPost — Project Overview

> A single guided tour of the whole application, written for instructors and
> reviewers. It explains **what UPost does**, **how it is built**, **how the
> pieces fit together**, and **where to find everything**. No prior knowledge of
> the codebase is assumed.

---

## 1. What the application is

**UPost automates social-media advertising for real-estate agents.** An agent
uploads photos of a property listing; UPost generates marketing captions and
creatives with AI, lets the agent review them, and then **auto-publishes** the
posts to social media on a schedule. Instagram is fully implemented; Facebook,
X/Twitter, and TikTok are planned and the architecture is built to drop them in.

The product is sold as a **subscription** (Stripe) with three tiers and a 14-day
free trial.

| Document | What it covers |
| --- | --- |
| `ClaudeDesign/PRODUCT_SPEC.md` | Full product & functional specification |
| `ClaudeDesign/BRAND_GUIDE.md` | Brand / visual identity rules |
| `CLAUDE.md` | Engineering guide (architecture & conventions) |
| `Reports/FUNCTIONAL_TEST_REPORT.md` | Manual functional test results |
| `Reports/GRADING_TEST_REPORT.md` | Grading-oriented test report |
| `Reports/META_SETUP.md` | Instagram / Meta app setup runbook |
| `SECURITY_AUDIT.md` | Security review & findings |

---

## 2. Technology stack

| Layer | Technology | Notes |
| --- | --- | --- |
| Front-end | **Vite + React 18, JavaScript (`.jsx`)** | Not TypeScript by design. React Router for routing, Axios for HTTP. |
| Styling | **CSS variables (design tokens)** | A small in-house design system; **no Tailwind**, no CSS framework. |
| Back-end | **Supabase** | Postgres (with Row-Level Security), Auth, Storage, and Edge Functions (Deno/TypeScript). There is **no separate Node/Express API server and no ORM**. |
| Images | **Cloudinary** | Listing photos upload directly from the browser using a short-lived signature minted server-side. |
| Billing | **Stripe** | Hosted Checkout & Customer Portal; a webhook keeps the database in sync. |
| AI captions | **Claude API** (Anthropic) | Called from an Edge Function, never the browser. |

**Key principle:** the browser never holds a secret key. Anything sensitive
(Cloudinary signing, Stripe, Claude, Instagram tokens) happens inside Supabase
Edge Functions that run with elevated privileges.

---

## 3. How to run it

```bash
npm install
npm run dev             # Vite dev server → http://localhost:3000
npm run build           # production build → dist/
npm run preview         # preview the production build
npm run lint            # ESLint

# Local Supabase stack (Postgres + Auth + Storage + Studio):
npm run db:start        # start the stack
npm run db:reset        # re-apply every migration from scratch
npm run db:push         # push migrations to the linked cloud project
npm run functions:serve # run the Edge Functions locally
npm run db:stop         # stop the stack
```

- **Front-end config** lives in `.env.local` (gitignored): `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY`, `VITE_CLOUDINARY_CLOUD_NAME` — all non-secret,
  browser-safe values.
- **Server secrets** for Edge Functions are documented in
  `supabase/functions/.env.example` and pushed with
  `scripts/set-supabase-secrets.ps1` (or `.sh`).
- There is **no automated test framework** — verification is manual and
  documented in `Reports/`.

---

## 4. Architecture at a glance

```
        Browser (React SPA)
                │
                ├── reads & writes ──────────────►  Supabase Postgres
                │   (supabase-js client)              guarded by Row-Level
                │                                     Security (RLS)
                │
                └── invokes (Axios) ─────────────►  Supabase Edge Functions
                                                      (Deno, service-role key)
                                                          │
                            ┌─────────────────────────────┼───────────────────┐
                            ▼              ▼               ▼                   ▼
                       Claude API     Cloudinary        Stripe          Instagram
                       (captions)     (images)        (billing)         (publishing)
```

There are **two paths to the database**, and the distinction is the most
important idea in the codebase:

1. **Direct reads/writes from the browser** go through the Supabase client and
   are constrained by **Row-Level Security (RLS)** — database policies that only
   let a user see rows belonging to their own team. RLS *is* the security
   boundary; there is no server-side auth layer in front of it.

2. **Slow, AI, secret, or publishing work** runs in **Edge Functions**. These
   use the **service-role key**, which **bypasses RLS**, so each function must
   check the caller's identity and scope its own queries.

---

## 5. The data model

Defined in `supabase/migrations/0001_init.sql` (later migrations extend it).
Everything is **scoped to a team** so a brokerage's data is isolated.

| Table | Purpose | Key relationships |
| --- | --- | --- |
| `teams` | A workspace / brokerage | — |
| `profiles` | One row per auth user; carries `team_id` and `role` (owner/agent/assistant) | → `auth.users`, → `teams` |
| `brand_kits` | One per team: logo, colors, font, contact, disclaimer | → `teams` (unique) |
| `listings` | A property/campaign: address, price (cents), beds/baths/sqft, highlights, status | → `teams` |
| `images` | Uploaded & processed photos for a listing | → `listings` |
| `posts` | A generated creative: caption, hashtags, format, chosen images, status | → `listings` |
| `schedule_entries` | "Publish this post to this platform at this time" | → `posts` |
| `social_accounts` | A user's connected Instagram (token, expiry, external id) | → `auth.users` |

**Status lifecycles** are modeled as Postgres enums:
- listing: `draft → active → sold → archived`
- image: `uploaded → processing → ready → failed`
- post: `draft → approved → scheduled → published → failed`
- schedule entry: `scheduled → publishing → published → failed → cancelled`
- platform: `instagram | facebook | twitter | tiktok`

### How team isolation works (RLS)
A SQL function `current_team_id()` returns the caller's `team_id`. Every
team-scoped table has a policy of the form *"row is visible only if its
`team_id` (or its parent's) equals `current_team_id()`."* On signup, a database
trigger (`0002_auth_bootstrap.sql`) automatically creates the user's team,
owner profile, and brand kit, so a logged-in user always has a team.

### Migration history (apply in filename order)
| File | Adds |
| --- | --- |
| `0001_init.sql` | Core schema + RLS policies |
| `0002_auth_bootstrap.sql` | Signup trigger (auto-create team/profile/brand kit) |
| `0003_brand_assets.sql` | Public `brand-assets` storage bucket for logos |
| `0004_dispatch_cron.sql` | `pg_cron` job that runs the publisher every minute |
| `0005_listing_media_policies.sql` | Storage policies for the `listing-media` bucket |
| `0006_indexes_and_touch.sql` | Indexes + `updated_at` touch triggers |
| `0007_cloudinary.sql` | Cloudinary columns on `images` |
| `0008_billing.sql` | `subscriptions` table + `team_is_entitled()` |
| `0009_fix_profile_policy.sql` | Security fix: stop `team_id`/`role` hijacking |

---

## 6. The end-to-end user journey

This is the feature flow an instructor can follow click-by-click. Each app route
is one React page (`src/pages/*`); dashboard routes are gated by `ProtectedRoute`.

| Step | Route / Page | What happens |
| --- | --- | --- |
| 1. Discover | `/` — `Landing` | Marketing page + pricing (the three plans). |
| 2. Sign up / in | `/login` — `Login` | Supabase Auth email/password. A trigger provisions team + brand kit. |
| 3. Overview | `/dashboard` — `Dashboard` | Stats and recent activity (computed in `profile.js`). |
| 4. Set up brand | `/settings/brand` — `BrandSettings` | Upload logo, set colors/contact/disclaimer (the `brand_kits` row). |
| 5. Create a listing | `/listings/new` — `NewListing` | Enter address/price/details and **upload photos** (direct to Cloudinary). |
| 6. Generate content | `/listings/:id` — `ListingDetail` | Trigger AI caption/hashtag generation → a draft **post**. Review & edit. |
| 7. Schedule | `SchedulePostModal` | Pick platform + time → creates a `schedule_entry`. |
| 8. Auto-publish | (background) | A cron job publishes due entries to Instagram. |
| 9. Calendar | `/calendar` — `Calendar` | See scheduled/published posts over time. |

Supporting feature components: `ImageUploader` (upload), `PostPreview` (review),
`SchedulePostModal` (scheduling).

---

## 7. The back-end: Edge Functions

All under `supabase/functions/` (Deno, TypeScript). The browser calls the
JWT-authenticated ones through `src/lib/api.js` (an Axios instance that attaches
the user's auth token). Cron- and webhook-triggered ones use their own secrets.

| Function | Trigger | Responsibility |
| --- | --- | --- |
| `generate-content` | App (Axios) | Calls Claude to write a caption + hashtags for a listing → draft post. |
| `process-images` | App | Image-enhancement seam; currently advances images to `ready` (placeholder for real processing). |
| `cloudinary-sign` | App | Returns a short-lived, team-scoped upload signature so the browser can upload **directly** to Cloudinary. |
| `connect-social` | App + OAuth callback | Instagram OAuth: `?action=start` returns an authorize URL; the callback exchanges the code for a long-lived token and stores it in `social_accounts`. OAuth `state` is HMAC-signed. |
| `publish-post` | App | User-triggered single publish of one `schedule_entry`; authorizes the caller, then delegates to the shared publisher. |
| `dispatch-due-posts` | **Cron** (every minute) | No user JWT — authed by an `x-cron-secret` header. Finds due `schedule_entries` and publishes them in batches. |
| `create-checkout-session` | App | Returns a hosted Stripe Checkout URL for a chosen plan. |
| `create-portal-session` | App | Returns a Stripe Customer Portal URL to manage the subscription. |
| `stripe-webhook` | **Stripe** | No JWT — verified by Stripe signature. Syncs the `subscriptions` table on billing events. |

### Shared modules (`supabase/functions/_shared/`)
- `publish.ts` — the **adapter-based** publishing core: `runPublish()` plus a
  `PUBLISHERS` map keyed by platform. **Adding a platform = adding one adapter to
  this map** (Instagram is the only one implemented today). It also resolves a
  public image URL the platform can fetch (Cloudinary `cld:` public id → delivery
  URL, or a legacy storage key → signed temporary URL).
- `cloudinary.ts`, `stripe.ts`, `oauth.ts` — integration helpers.
- `cors.ts` — an **origin allowlist** (`corsHeaders(req)`), not a wildcard.
- `validate.ts` — `isUuid()` input validation so bad ids return a clean 400
  instead of leaking a database error.

---

## 8. Security model (how data stays isolated)

This is the part most worth understanding:

1. **Row-Level Security is the boundary.** Browser queries can only ever touch
   the caller's own team rows, enforced in the database — not in app code.
2. **Edge Functions bypass RLS** (service-role key) and therefore re-check
   authorization themselves and scope every query by team/owner.
3. **No secrets in the browser.** Cloudinary signing, Stripe, Claude, and
   Instagram tokens are all server-side. The browser only receives short-lived,
   narrowly-scoped artifacts (an upload signature, a redirect URL).
4. **Signed/verified callbacks.** The Stripe webhook is verified by signature;
   the Instagram OAuth `state` is HMAC-signed; the cron endpoint requires a
   secret header.
5. **Defense in depth at the edge.** CORS allowlisting (`cors.ts`), UUID input
   validation (`validate.ts`), and a Content-Security-Policy in `public/_headers`
   (mirrored into `vite.config.js`).

Full details and findings are in `SECURITY_AUDIT.md`.

---

## 9. Billing (Stripe)

- Three plans defined in `src/lib/plans.js` — **Creator $29/mo**,
  **Studio $79/mo** (popular), **Team $199/mo** — each with listing / post /
  channel limits; 14-day trial.
- Prices in `plans.js` are **display only**; the real amount is the Stripe Price
  object. Checkout sends `{ plan, interval }` and the server resolves it to a
  configured Price ID, so the browser can never choose an arbitrary price.
- Access is gated by the database function `team_is_entitled()` (server side),
  mirrored in the UI by `isEntitled()` in `src/lib/billing.js`.
- Setup runbooks/scripts live in `infra/stripe/`.

---

## 10. Front-end structure (where the code lives)

```
src/
├── main.jsx                  # app entry; imports global styles
├── App.jsx                   # all routes (table in §6)
├── pages/                    # one component per route
│   ├── Landing.jsx  Login.jsx  Dashboard.jsx
│   ├── Listings.jsx  ListingDetail.jsx  NewListing.jsx
│   ├── Calendar.jsx  BrandSettings.jsx  NotFound.jsx
├── components/
│   ├── ui/                   # design-system primitives (Button, Card, Modal, …)
│   ├── shell/                # AppShell (sidebar + topbar), Sidebar
│   ├── auth/                 # ProtectedRoute
│   ├── upload/  review/  schedule/   # feature components
├── lib/                      # the data layer (see below)
└── styles/                   # tokens.css, shell.css, globals.css
```

### The data layer (`src/lib/`) — pages call these, not Supabase directly
| Module | Responsibility |
| --- | --- |
| `supabase.js` | The browser Supabase client |
| `auth.jsx` | React auth context (session/user, signIn/signUp/signOut) |
| `api.js` | Axios instance pointed at Edge Functions; auto-attaches the auth token |
| `listings.js` | Listings + images CRUD |
| `posts.js` | Posts / creatives |
| `schedule.js` | Schedule entries |
| `brand.js` | Brand kit |
| `social.js` | Connected social accounts |
| `profile.js` | Profile + dashboard stats |
| `cloudinary.js` | Browser-side signed upload + optimized delivery URLs |
| `billing.js` | Stripe checkout/portal + `isEntitled()` |
| `plans.js` | Subscription plan catalog |
| `format.js` | Price (cents↔dollars) and number helpers |

**Conventions:** path alias `@/` → `src/`; styling via design tokens
(`var(--…)`) only; icons from `lucide-react`; channels render as generic colored
tiles (never platform logos — a brand rule).

---

## 11. External services & their config

| Service | Browser-exposed | Server secret(s) |
| --- | --- | --- |
| Supabase | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | service-role key (auto-injected in hosted runtime) |
| Cloudinary | `VITE_CLOUDINARY_CLOUD_NAME` | `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Claude | — | `ANTHROPIC_API_KEY` (`CAPTION_MODEL` default `claude-sonnet-4-6`) |
| Stripe | — | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, per-plan price IDs |
| Instagram | — | `INSTAGRAM_APP_ID/SECRET`, `CONNECT_REDIRECT_URI`, `APP_URL`, `OAUTH_STATE_SECRET` |
| Cron | — | `CRON_SECRET` |

The full annotated list is in `supabase/functions/.env.example`.

> **Note on external gating:** Instagram Content Publishing requires an IG
> Business/Creator account and **Meta app review** — this is the main external
> dependency that gates a real launch. See `Reports/META_SETUP.md`.

---

## 12. Repository map (top level)

```
ClaudeDesign/   Product spec, brand guide, design notes
Codex/          Brand assets (logos, manual PDF)
infra/          Stripe & Cloudinary setup runbooks/scripts
public/         Static assets + _headers (production CSP/security headers)
Reports/        Manual test reports + Meta setup runbook
scripts/        set-supabase-secrets.{ps1,sh} and helpers
src/            React single-page app (see §10)
supabase/
  ├── migrations/   Database schema & RLS (apply in order)
  └── functions/    Edge Functions (Deno) + _shared/ helpers
CLAUDE.md       Engineering guide for AI assistants
SECURITY_AUDIT.md  Security review
PROJECT_OVERVIEW.md  ← this file
```

---

## 13. Quick "where do I look for…?" index

- **The big picture / how a request flows** → §4, and `CLAUDE.md`.
- **What the product is supposed to do** → `ClaudeDesign/PRODUCT_SPEC.md`.
- **Database tables & relationships** → §5 and `supabase/migrations/0001_init.sql`.
- **How team data is kept private** → §8 (RLS) and the policies in `0001`/`0009`.
- **Where AI captions are generated** → `supabase/functions/generate-content/`.
- **How publishing works / adding a platform** → `_shared/publish.ts` (§7).
- **Billing / plans / entitlement** → §9, `src/lib/plans.js`, `billing.js`.
- **The UI pages** → `src/pages/` (route table in §6).
- **How images get uploaded** → `cloudinary-sign` function + `src/lib/cloudinary.js`.
- **Proof it works** → `Reports/FUNCTIONAL_TEST_REPORT.md`, `GRADING_TEST_REPORT.md`.
