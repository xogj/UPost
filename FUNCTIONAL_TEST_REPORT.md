# UPost — Front-End Functional Test Report

**Date:** 2026-06-25
**Scope:** All routes/pages, UI components, build, lint, dev server, routing, assets.
**Method:** Static review of every page/component + `npm run build`, `npm run lint`, dev-server route smoke test (HTTP 200 checks), CSS-class resolution check.

---

## 1. Test results at a glance

| Check | Result |
|---|---|
| Production build (`npm run build`) | ✅ Pass — 1600 modules, no errors, ~205 kB JS |
| Lint (`npm run lint`) | ❌ **Fails to run** — ESLint config incompatible |
| Dev server boot (`npm run dev`) | ✅ Pass — ready in ~0.6 s on :3000 |
| All 7 routes serve | ✅ 200 — `/`, `/login`, `/dashboard`, `/listings`, `/listings/new`, `/calendar`, `/settings/brand` |
| Brand/logo assets | ✅ Present and served |
| CSS classes used by pages | ✅ All resolve (no broken layouts) |
| Env vars (`VITE_SUPABASE_*`) | ✅ Present in `.env.local` |

**Bottom line:** The app **builds and renders correctly** as a UI prototype. The functional gaps are that **almost nothing is wired to real behavior** — pages show hardcoded mock data, there is no auth, and most buttons/forms don't act. Plus one hard tooling break (lint).

---

## 2. Errors (should fix)

### 🔴 E1 — `npm run lint` is broken (ESLint 9 vs legacy config)
ESLint 9.39 requires a flat config (`eslint.config.js`), but the repo ships `.eslintrc.cjs`. Running lint errors out immediately:
> `ESLint couldn't find an eslint.config.(js|mjs|cjs) file.`
**Fix:** Migrate to a flat `eslint.config.js` (port the `react`, `jsx-runtime`, `react-hooks` extends and the `react/prop-types: off` rule), or pin ESLint to v8. Until then CI/`npm run lint` cannot pass.

### 🔴 E2 — No authentication anywhere
- `Login.jsx` "Sign in" / "Continue with Instagram" buttons have no handlers — they do nothing.
- The form is not a `<form>`, so pressing Enter does not submit, and there's no email/password state.
- "Create an account" links to `/dashboard` (bypasses signup entirely).
- **No route guard:** `/dashboard`, `/listings`, `/calendar`, `/settings/brand` are reachable directly with no session. `supabase.auth` is never called from any page.
**Fix:** Wire `supabase.auth.signInWithPassword` / OAuth, add a session-aware protected-route wrapper, redirect unauthenticated users to `/login`.

### 🔴 E3 — No catch-all / 404 route
`App.jsx` has no `<Route path="*">`. Any unknown URL (e.g. `/foo`, a stale link) renders a **blank white page** with no feedback.
**Fix:** Add a `*` route rendering a NotFound page (and ideally a redirect to `/dashboard` or `/`).

---

## 3. Functional gaps (mock UI not connected to data)

These don't throw, but the features they imply don't work. `src/lib/listings.js` already has the correct Supabase data functions — they are simply **never imported by any page.**

### 🟠 F1 — Listings page uses hardcoded data
`Listings.jsx` renders a static `LISTINGS` array. `getListings()` is never called. New listings never appear.

### 🟠 F2 — "New listing" form doesn't save
`NewListing.jsx` `submit()` has a `// TODO: insert into Supabase` and just `navigate('/listings')`. `createListing()` is never called; entered data is discarded.

### 🟠 F3 — Listing detail ignores the `:id`
`ListingDetail.jsx` hardcodes the title "128 Maple Ave" and a static `POSTS` array regardless of which listing was opened. `getListing(id)` is never called; `id` is used only for the cosmetic "Listing #{id}" label. Every listing shows identical content.

### 🟠 F4 — Image upload goes nowhere
`ImageUploader` is presentational and accepts an `onFiles` callback, but `ListingDetail` renders `<ImageUploader />` with **no `onFiles` prop** — selected/dropped files are silently dropped. No upload to the `listing-media` bucket.

### 🟠 F5 — Dashboard & Calendar are fully static
`Dashboard.jsx` (stats, bar chart, channels) and `Calendar.jsx` (`SCHEDULED`) are hardcoded mock data. The Week/Month/Quarter tabs change a label but not the data.

### 🟠 F6 — Non-functional action buttons (no handlers)
All of these are decorative right now: **Export** (Dashboard), **Regenerate** & **Schedule all** (ListingDetail), **Schedule post** (Calendar), **Save changes** (Brand kit), **Edit caption** / **Regenerate** (PostPreview), the **Notifications** bell, and the **topbar Search** input.

---

## 4. Minor issues / polish

- **🟡 M1 — `.env.example` missing.** `supabase.js` warns "copy `.env.example` to `.env`", and `CLAUDE.md` references it, but the file doesn't exist (only `.env.local` / `.env.keys`). Add `.env.example` for onboarding, or update the message.
- **🟡 M2 — `Avatar.initials()` is fragile.** A name with a trailing/double space yields an empty segment and `p[0]` is `undefined`. Filter empty parts before mapping. (Current data is safe; future dynamic names may not be.)
- **🟡 M3 — Calendar day numbers are arbitrary.** Days render as `17 + i` (17–23) unrelated to any real date; fine for a mock, but should derive from the selected week once wired.
- **🟡 M4 — Topbar search input has no associated label** (a11y). Add an `aria-label`.
- **🟡 M5 — `.env.keys` contains secrets** (`SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`). Confirm it's gitignored — service-role/API keys must never be committed or shipped to the browser.

---

## 5. Suggested priority order

1. **E1** — fix lint config (quick, unblocks tooling/CI).
2. **E3** — add a 404 route (quick, removes blank-page failure mode).
3. **E2** — real auth + protected routes (foundational).
4. **F2 → F1 → F3 → F4** — wire the listings CRUD + upload path using the existing `src/lib/listings.js` helpers (the core product loop).
5. **F5/F6** — connect dashboard/calendar data and action buttons.
6. **M1–M5** — polish & hygiene.

*No runtime crashes or build errors were found — the issues above are missing wiring and one tooling break, not broken rendering.*
