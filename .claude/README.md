# UPost

Automated social media ad creation for real estate agents. Agents upload listing
photos; UPost edits them, generates captions/creatives, and auto-publishes to
Instagram on a schedule (Facebook, X/Twitter, TikTok planned).

See [`PRODUCT_SPEC.md`](./PRODUCT_SPEC.md) for the full product & functional spec.

## Tech stack

- **Front-end:** Vite + React (JavaScript), React Router DOM, Axios
- **Back-end:** Supabase — Postgres + Auth + Storage + Edge Functions
- **UI:** UPost Design System (tokens + components in `src/components`)

## Project layout

```
upost/
├─ index.html              # Vite entry
├─ vite.config.js
├─ src/
│  ├─ main.jsx             # React + Router bootstrap
│  ├─ App.jsx              # routes
│  ├─ lib/
│  │  ├─ supabase.js       # Supabase client (auth/db/storage)
│  │  ├─ api.js            # Axios instance (Edge Functions)
│  │  └─ listings.js       # data access example
│  ├─ components/
│  │  ├─ ui/               # Button, Card, Badge, Input, Tabs, …
│  │  ├─ shell/            # AppShell + Sidebar
│  │  ├─ upload/           # ImageUploader
│  │  └─ review/           # PostPreview
│  ├─ pages/               # Landing, Login, Dashboard, Listings, …
│  └─ styles/              # tokens.css, shell.css, globals.css
├─ public/brand/           # logo + icon assets
└─ supabase/
   ├─ config.toml          # local stack config
   ├─ migrations/          # SQL schema (+ RLS policies)
   └─ functions/           # Edge Functions: generate-content, publish-post
```

## Prerequisites

- Node.js 20+
- [Supabase CLI](https://supabase.com/docs/guides/cli) (for the local backend)

## Getting started

```bash
npm install
cp .env.example .env        # fill in your Supabase URL + anon key

supabase start              # boots local Postgres/Auth/Storage/Studio
supabase db reset           # applies migrations in supabase/migrations

npm run dev                 # Vite dev server → http://localhost:3000
```

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run lint` | Lint with ESLint |
| `npm run db:reset` | Reset local DB and re-run migrations |
| `npm run functions:serve` | Serve Edge Functions locally |
