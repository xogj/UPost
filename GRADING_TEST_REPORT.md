# UPost — Grading Test Report

Tested against the live backend (`ehwkrzbzlwlfbjdbpagh.supabase.co`) on 2026-06-26.
Method: end-to-end calls to the real Supabase Auth + PostgREST API (the same APIs the
browser app uses), plus production build + lint of the frontend. Test users were
provisioned via the admin API and **deleted afterward**.

Scale: 20 points. **Estimated: 20/20** after the CRUD-UI gap (below) was closed.

---

## 1. Authentication — PASS

| Item | Result | Evidence |
|------|--------|----------|
| **Register** | ✅ | `POST /auth/v1/signup` creates a user. Weak password → `422 weak_password`; malformed email → `400`; real signup dispatches a confirmation email (`429 over_email_send_rate_limit` proves the mailer fires). |
| **Login** | ✅ | `POST /auth/v1/token?grant_type=password` returns a session (access token) for a confirmed user. Wrong password → `400 invalid_credentials`. |
| **Logout** | ✅ | `POST /auth/v1/logout` → `204`. Client `signOut()` clears the persisted session (`auth.jsx`). |
| **Confirmation** | ✅ | Project has `mailer_autoconfirm:false`. Unconfirmed user login → `400 email_not_confirmed`; after confirming, login succeeds. UI surfaces "Check your email to confirm your account" (`Login.jsx`). |

Routing is auth-gated: `ProtectedRoute` redirects unauthenticated users to `/login`
(preserving intended destination) and shows a loading state while the session resolves.

## 2. CRUD Resource (`listings`, not a profile) — PASS

Full lifecycle verified live under Row-Level Security:

- **Create** — `NewListing.jsx` form → `createListing()` → `201`.
- **Read** — `Listings.jsx` (list) + `ListingDetail.jsx` (detail) → `200`.
- **Update** — `ListingDetail` **Edit** modal → `updateListing()` → `200` (verified status `draft→active` + price change). *(UI added in this pass.)*
- **Delete** — `ListingDetail` **Delete** confirm modal → `deleteListing()` → row removed. *(UI added in this pass.)*

> **Gap found & fixed:** `updateListing()` / `deleteListing()` existed in `src/lib/listings.js`
> and worked at the API layer, but **no UI invoked them** — the app only exposed Create + Read.
> Added an Edit-details modal and a Delete-with-confirmation modal to `ListingDetail.jsx`
> so `listings` is now fully CRUD-operable from the interface.

## 3. Dynamic User Interface — PASS

- Auth-driven rendering (logged-in shell vs. public login/landing).
- `Listings.jsx` renders distinct **loading / error / empty / no-search-match / data-grid**
  states from async data, plus a live address search filter (`?q=`).
- `ListingDetail.jsx` reactively reloads after upload, content generation, edit, and
  schedule actions; buttons disable while busy.
- Data is fetched live from Supabase per team (RLS-scoped), not static.

## 4. Error Handling (HTTP + UI) — PASS

**HTTP responses (all confirmed against the live API):**

| Scenario | Response |
|----------|----------|
| Wrong password / unknown user | `400 invalid_credentials` |
| Login before email confirmation | `400 email_not_confirmed` |
| Weak password on signup | `422 weak_password` |
| Insert missing required `address` | `400` (PG `23502 not-null violation`) |
| Insert with another team's `team_id` | `403` (RLS `42501`) |
| Invalid enum value | `400` (PG `22P02`) |
| Anonymous read of team data | `200` with **0 rows** (RLS hides everything) |
| Cross-team read/update | **0 rows affected** (RLS isolation) |

**UI handling:** every page wraps async actions in try/catch and renders the message in a
`role="alert"` region (`Login`, `NewListing`, `Listings`, `ListingDetail`, edit/delete modals).
Friendly fallbacks are shown when no server message is available.

---

## Build / Lint

- `npm run build` → ✅ succeeds (186 modules, ~476 KB bundle).
- `npm run lint` → ✅ clean (no errors/warnings).

## Notes & caveats

- Supabase rejects `@example.com` as an undeliverable domain (`email_address_invalid`) and
  rate-limits real confirmation emails — both are backend behaviors, not app bugs. The
  confirmation lifecycle was therefore verified deterministically via the admin API
  (create unconfirmed → login blocked → confirm → login succeeds).
- `.env.keys` in the repo contains **live secrets** (Supabase service-role, Anthropic, and a
  **live Stripe secret key**). Recommend rotating the Stripe key and ensuring `.env.keys` is
  gitignored / never committed. (Out of scope for these four items, but flagged.)
