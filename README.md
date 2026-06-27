# UPost

Automated social-media ad creation for real estate agents. Agents upload listing
photos; UPost edits them, generates captions/creatives, and auto-publishes to
Instagram on a schedule.

This is a single repo (monorepo) split into a **frontend** and a **backend** with
a security-oriented boundary between them.

## Layout

```
UPost/
├── frontend/     # Vite + React SPA (JavaScript/.jsx). npm workspace.
├── backend/      # Supabase: migrations, Edge Functions, config + ops (infra/, scripts/)
├── docs/         # product spec, brand guide, reports, brand assets, security audit
├── package.json  # umbrella: npm workspaces + delegating scripts
├── SECURITY.md   # disclosure policy + trust boundary
└── CLAUDE.md     # guidance for Claude Code / contributors
```

Why the split: the backend holds the security-sensitive surface — RLS migrations,
service-role Edge Functions, and server secrets — kept in its own tree with its
own `.gitignore` and (via `.github/CODEOWNERS`) required review, separate from the
public, browser-shipped frontend bundle.

## Quick start

```bash
npm install            # one install at the root (workspaces) — uses the frontend deps + tooling
cp frontend/.env.example frontend/.env.local          # fill in VITE_* values
cp backend/supabase/functions/.env.example backend/supabase/functions/.env   # server secrets

npm run dev            # frontend dev server  → http://localhost:3000
npm run build          # production build      → frontend/dist/
npm run lint           # ESLint (frontend)
```

> On a network with TLS interception, prefix Node commands with
> `NODE_OPTIONS=--use-system-ca` so installs trust the Windows cert store.

## Backend (Supabase)

Supabase commands run from the umbrella and operate on `backend/supabase/`:

```bash
npm run db:start       # local Postgres/Auth/Storage/Studio
npm run db:reset       # re-apply all migrations
npm run db:push        # push migrations to the linked remote project
npm run functions:serve

# push Edge Function secrets (run from backend/)
cd backend && pwsh scripts/set-supabase-secrets.ps1     # or bash scripts/set-supabase-secrets.sh
```

## Security tooling

- **Secret scanning** — a pre-commit hook (`.husky/pre-commit`) blocks staged
  commits that look like they contain a credential. It uses `gitleaks` if
  installed, otherwise a built-in regex scan. Full scan: `npm run secrets:scan`.
- **Ownership** — `.github/CODEOWNERS` requires review on `/backend/` (replace the
  `@OWNER` placeholder with a real handle and enable Code Owner review in branch
  protection).
- **Policy** — see [`SECURITY.md`](./SECURITY.md).

## Deploying the frontend

The frontend is a static build. On your host (Vercel/Netlify/etc.) set the
**build root / base directory to `frontend/`**, build command `npm run build`,
and publish directory `frontend/dist`. Security headers ship via
`frontend/public/_headers` (mirrored into `frontend/vite.config.js` for dev).

See [`CLAUDE.md`](./CLAUDE.md) for architecture details and
[`docs/ClaudeDesign/PRODUCT_SPEC.md`](./docs/ClaudeDesign/PRODUCT_SPEC.md) for the
full product spec.
