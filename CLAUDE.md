# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

UPost — automated social media ad creation for real estate agents. Agents upload
listing photos; UPost edits them, generates captions/creatives, and
auto-publishes to Instagram on a schedule (Facebook, X/Twitter, TikTok planned).

Full product & functional spec: [`docs/ClaudeDesign/PRODUCT_SPEC.md`](./docs/ClaudeDesign/PRODUCT_SPEC.md).
Brand rules live in [`docs/ClaudeDesign/BRAND_GUIDE.md`](./docs/ClaudeDesign/BRAND_GUIDE.md).

## Repo layout (monorepo)

The repo is split into a **frontend** and a **backend** under one npm-workspaces
umbrella. Paths in this document are written relative to these roots:

- **`frontend/`** — the Vite + React app (an npm workspace). Contains `src/`,
  `public/`, `index.html`, `vite.config.js`, `eslint.config.js`,
  `.prettierrc.json`. So `src/lib/api.js` ⇒ `frontend/src/lib/api.js`, and the
  `@/` alias resolves to `frontend/src`.
- **`backend/`** — Supabase + ops. Contains `supabase/` (migrations, functions,
  config), `infra/` (Stripe/Cloudinary runbooks), `scripts/`. So
  `supabase/functions/…` ⇒ `backend/supabase/functions/…`. Supabase CLI commands
  run from `backend/` (the root `npm run db:*` scripts `cd` there for you).
- **`docs/`** — `ClaudeDesign/` (spec, brand guide), `Reports/`, `Codex/` (brand
  assets), `SECURITY_AUDIT.md`.
- **root** — the umbrella `package.json` (workspaces + delegating scripts),
  `CLAUDE.md`, and security tooling (`SECURITY.md`, `.github/CODEOWNERS`,
  `.gitleaks.toml`, `.husky/`). See [`README.md`](./README.md).

Secrets are tree-scoped: frontend `VITE_*` vars (public) in `frontend/.env.local`;
server secrets in `backend/supabase/functions/.env` (and `backend/.env.keys`),
never bundled. A pre-commit `gitleaks` scan blocks staged credentials.

## Tech stack (do not reintroduce TypeScript)

- **Front-end:** Vite + React, **JavaScript (.jsx)** — not TypeScript. React
  Router DOM for routing, Axios for HTTP.
- **Back-end:** Supabase — Postgres (with RLS), Auth, Storage, Edge Functions
  (Deno). There is no separate Node API server or ORM.
- **Third-party:** **Cloudinary** stores/serves listing images (signed direct
  upload from the browser); **Stripe** handles subscription billing (hosted
  Checkout/Portal). Both are driven through Edge Functions — no secret keys or
  SDKs in the browser.

## Commands

All commands run from the **repo root**; the umbrella `package.json` delegates to
the `frontend` workspace or to `supabase` in `backend/`.

```bash
npm install             # one install at the root (npm workspaces)
npm run dev             # Vite dev server → http://localhost:3000
npm run build           # production build → frontend/dist/
npm run preview         # preview the build
npm run lint            # ESLint (frontend only)

npm run db:start        # local Postgres/Auth/Storage/Studio (cd backend && supabase start)
npm run db:stop         # stop the local stack
npm run db:reset        # re-apply all migrations from scratch (supabase db reset)
npm run db:push         # push migrations to the linked remote project
npm run functions:serve # serve Edge Functions locally

npm run secrets:scan    # gitleaks secret scan (the pre-commit hook runs it too)
```

On a TLS-intercepting network, prefix Node commands with
`NODE_OPTIONS=--use-system-ca` so installs trust the Windows cert store.

There is **no test framework** configured — no vitest/jest/playwright. Verification
is manual (see `docs/Reports/FUNCTIONAL_TEST_REPORT.md`; `docs/Reports/` also holds
`GRADING_TEST_REPORT.md` and `META_SETUP.md`, and `docs/SECURITY_AUDIT.md`). Edge
Function secrets for local/remote are set with `backend/scripts/set-supabase-secrets.ps1`
(or `.sh`), run from `backend/`. Code style is enforced by Prettier
(`frontend/.prettierrc.json`: semicolons, single quotes, trailing commas, 100-col,
2-space) — match it; there is no `format` npm script, run `npx prettier` directly.

## Architecture

Single-page React app talking directly to Supabase.

- **`src/pages/*`** — one component per route, wired up in `src/App.jsx`. Each
  dashboard page renders its own `<AppShell>` to set its title/actions.
- **`src/components/ui/*`** — the UPost Design System primitives (Button, Card,
  Badge, IconButton, Input, Tabs, Avatar, Stat). Import via `@/components/ui`.
  They style themselves with CSS variables (the design tokens) via inline
  styles — there is no Tailwind.
- **`src/components/shell/*`** — `AppShell` (sidebar + topbar) and `Sidebar`.
- **`src/styles/`** — `tokens.css` (brand design tokens), `shell.css`, and
  `globals.css` (imports both, plus base resets and layout helpers like `.row`,
  `.col`, `.grid-3`). `globals.css` is imported once in `main.jsx`.
- **`src/lib/`** — the data layer. `supabase.js` (the browser client), `api.js`
  (an Axios instance pointed at Edge Functions, auto-attaching the auth token),
  `auth.jsx` (the React auth context: session/user + signIn/signUp/signOut), and
  one module per domain object: `listings.js`, `posts.js`, `schedule.js`,
  `brand.js`, `social.js`, `profile.js` (also computes dashboard stats),
  `billing.js` (Stripe checkout/portal + `isEntitled()`), `plans.js`
  (subscription plan definitions), `cloudinary.js` (browser-side signed upload +
  optimized delivery URLs), plus `format.js` (price cents↔dollars and number
  parsing helpers). Pages should call these helpers rather than building Supabase
  queries inline.
- **`src/components/{upload,review,schedule}/*`** — feature components:
  `ImageUploader`, `PostPreview`, `SchedulePostModal`. (UI primitives also include
  `Modal`, `Select`, `Textarea` beyond those listed above.)

### Data flow & the key seams

1. **Reads/writes go through the Supabase client** (`supabase.from('…')`). Access
   is scoped per team by **Row Level Security** defined in
   `supabase/migrations/0001_init.sql` — there is no server-side auth layer in
   app code; RLS is the boundary. The schema mirrors PRODUCT_SPEC.md §7. Policies
   key off the `current_team_id()` SQL function (it returns `profiles.team_id`
   for `auth.uid()`); new team-scoped tables should follow the same pattern.
   Migration `0002_auth_bootstrap.sql` adds a trigger on `auth.users` that
   auto-creates the team, owner `profile`, and `brand_kit` on signup (reading
   `team_name`/`name` from signup metadata) — so a logged-in user always has a
   team. Later migrations add: `listing-media` policies (`0005`), indexes/
   `updated_at` touch triggers (`0006`), Cloudinary columns on `images` (`0007`),
   Stripe `subscriptions` + `team_is_entitled()` (`0008`), and a profile-policy
   security fix that blocks `team_id`/`role` hijacking by splitting the old
   "own profile" FOR ALL policy into focused SELECT/UPDATE policies (`0009`).
   Migrations apply in filename order; name new ones `0010_…`+.
2. **Slow / AI / publishing work runs in Edge Functions** under
   `supabase/functions/` (Deno, `.ts`). They run with the **service-role key**
   and bypass RLS, so they must scope queries themselves. The functions:
   - `generate-content` — Claude captions/hashtags for a listing → draft post.
   - `process-images` — image-enhancement seam; currently just advances images
     `uploaded`/`processing` → `ready` (placeholder for real processing).
   - `publish-post` — user-triggered single publish; called with a
     `scheduleEntryId`, authorizes the caller, then delegates to `runPublish()`.
   - `dispatch-due-posts` — the **cron** path: no JWT, authed by an
     `x-cron-secret` header. Migration `0004_dispatch_cron.sql` schedules it
     every minute via `pg_cron`; it finds due `schedule_entries` and batches them
     through `runPublish()` (batch size from `DISPATCH_BATCH`).
   - `connect-social` — Instagram OAuth (`?action=start` → authorize URL; the GET
     callback exchanges the code for a long-lived token and upserts
     `social_accounts`). OAuth `state` is HMAC-signed in `_shared/oauth.ts`.
   - `cloudinary-sign` — returns a short-lived upload signature scoped to the
     caller's team/listing folder; the browser then uploads the file *directly*
     to Cloudinary (it never transits a function). Logic in `_shared/cloudinary.ts`.
   - `create-checkout-session` / `create-portal-session` — return a hosted Stripe
     URL to redirect to. `stripe-webhook` (no JWT; verified by signature) syncs
     `subscriptions` rows on Stripe events. Logic in `_shared/stripe.ts`.

   App code invokes the JWT-authed functions via Axios (`src/lib/api.js`).

   Cross-cutting helpers live in `_shared/`: `cors.ts` (`corsHeaders(req)` — an
   **origin allowlist** from `ALLOWED_ORIGINS`/`APP_URL`, not wildcard `*`; sets
   `Vary: Origin`) and `validate.ts` (`isUuid()` — UUID-validate caller-supplied
   ids before using them in queries so a bad value returns a generic 400 instead
   of leaking a Postgres cast error). New functions should use both.
3. **Publishing is adapter-based.** The shared core `runPublish()` and the
   `PUBLISHERS` map live in **`supabase/functions/_shared/publish.ts`** — both
   `publish-post` and `dispatch-due-posts` delegate to it. The map is keyed by
   platform; Instagram is the only one implemented. **Add a platform by adding an
   adapter to that map — do not branch on platform elsewhere.** `runPublish`
   resolves a public image URL the platform can fetch: an image's `original_key`
   is either a `cld:`-prefixed Cloudinary `public_id` (→ public delivery URL) or a
   legacy `listing-media` storage object key (→ signed temporary URL). Keep the
   `cld:` prefix constant in sync between `src/lib/listings.js` and
   `_shared/cloudinary.ts`.

### Conventions

- Path alias `@/` → `src/` (configured in `vite.config.js`).
- New UI lives in `src/components/ui` and re-exports from its `index.js`.
- Use design tokens (`var(--…)`), not hardcoded colors/spacing.
- `lucide-react` for icons. Channels render as generic colored tiles, never
  platform logos (brand rule).
- **Security headers / CSP** live in **three** places that must stay in sync:
  `public/_headers` (read by Netlify/Cloudflare Pages), `vite.config.js` (so
  dev/preview match production), and **`vercel.json`** at the repo root (Vercel
  ignores `_headers`, so the deployed app gets its headers from here). Editing one
  (e.g. adding a `connect-src`/`img-src` origin) means editing all three — keep
  them in sync, like the `cld:` prefix. `vercel.json` also pins the monorepo build
  output (`frontend/dist`) and the SPA rewrite.

## External dependencies (gating)

- **Instagram Content Publishing** requires an IG Business/Creator account and
  **Meta app review** — gates the MVP, start it early.
- **Claude API** for captions: `CAPTION_MODEL` (`claude-sonnet-4-6`) default;
  set server-side via `supabase secrets set ANTHROPIC_API_KEY=…`.
- Listing photos are uploaded to **Cloudinary** (signed direct upload; cloud name
  `VITE_CLOUDINARY_CLOUD_NAME` is browser-exposed, the API secret stays server-side
  in `cloudinary-sign`). The private Supabase Storage bucket `listing-media` is
  legacy and still supported by the publisher. Team logos live in the **public**
  `brand-assets` bucket (`0003_brand_assets.sql`), with writes restricted to the
  team's own folder (`team_id` as the first path segment).
- **Stripe billing**: `subscriptions` table + the DB `team_is_entitled()` check
  gate access (mirrored client-side by `isEntitled()` in `billing.js`). Server
  secrets: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and the per-plan price IDs
  (see `supabase/functions/.env.example`). `infra/stripe/` and `infra/cloudinary/`
  hold setup runbooks and helper scripts.
- **Instagram OAuth** (`connect-social`) needs `INSTAGRAM_APP_ID` /
  `INSTAGRAM_APP_SECRET`, `CONNECT_REDIRECT_URI`, and `APP_URL`; the cron path
  needs `CRON_SECRET`. See `supabase/functions/.env.example` and
  `docs/Reports/META_SETUP.md`.

