# Security Policy

## Reporting a vulnerability

Please report security issues **privately** — do not open a public issue.

- Email: xogjeison@gmail.com
- Or use GitHub's private **"Report a vulnerability"** (Security → Advisories).

Include steps to reproduce and impact. We aim to acknowledge within a few days.
Please give us reasonable time to remediate before any public disclosure.

## Trust boundary

UPost is a single-page app talking directly to Supabase. The security model:

- **Row Level Security (RLS) is the boundary.** There is no server-side auth
  layer in app code; team isolation is enforced by Postgres RLS policies in
  `backend/supabase/migrations/`, keyed off `current_team_id()`. Treat any new
  team-scoped table as a security change.
- **Edge Functions run with the service-role key and bypass RLS**, so they must
  scope every query themselves and validate caller-supplied ids
  (`_shared/validate.ts`). They also enforce an origin allowlist via
  `_shared/cors.ts`.
- **The frontend bundle is public.** Only `VITE_`-prefixed env vars reach the
  browser, and they are considered public (the Supabase anon key included — RLS,
  not the key, is what protects data). Server secrets (service-role key,
  Anthropic / Stripe / Instagram secrets, `CRON_SECRET`) live only in
  `backend/supabase/functions/.env` and are never bundled.

## Secrets hygiene

- Real secrets never get committed. Each side has its own `.gitignore`; only
  `*.env.example` placeholder files are tracked.
- A pre-commit secret scan (`.husky/pre-commit`, backed by `.gitleaks.toml`)
  blocks staged commits that look like they contain a credential. Run a full
  scan with `npm run secrets:scan`.
- If a secret is ever committed, **rotate it immediately** — git history and any
  mirror/CI logs must be assumed compromised.

## Reference

A point-in-time audit of the codebase lives in
[`docs/SECURITY_AUDIT.md`](./docs/SECURITY_AUDIT.md).
