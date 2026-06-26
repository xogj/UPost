# infra/

Infrastructure & integration runbooks for UPost — the operational glue that
isn't application code: third-party setup steps, the secrets that back them, and
verification tooling.

Application/runtime code still lives where it belongs (`src/`, `supabase/`);
this folder documents how the moving parts are wired and how to stand them up.

## Contents

- [`cloudinary/`](./cloudinary/) — image storage & delivery via Cloudinary
  (signed direct uploads + `f_auto,q_auto` delivery).

## Conventions

- **Secrets** are pushed from `supabase/functions/.env` with
  `scripts/set-supabase-secrets.{ps1,sh}`. Add a new secret there and it deploys
  on the next run — do not hardcode secrets in code or in this folder.
- Each integration folder has a `README.md` (setup + architecture) and may
  include a `verify-*` smoke test you can run after configuring secrets.
