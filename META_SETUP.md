# Instagram API setup (Instagram Login / direct API)

This wires UPost to Instagram for **connecting accounts** (`connect-social`) and
**publishing posts** (`publish-post` / `dispatch-due-posts`). We use the
**Instagram API with Instagram Login** (the *direct* API on
`graph.instagram.com`) — users authorize on instagram.com and we publish with
their own long-lived Instagram token. **No Facebook Page is required.**

When you have the keys, you only need to fill in
`supabase/functions/.env` (copy from `.env.example`) and run the deploy steps in
§5. Everything in code is already built.

---

## 0. Prerequisites (the account side)

These are account requirements, not code:

1. An **Instagram Business or Creator** account (switch in the IG app:
   Settings → Account type and tools → Switch to professional account).
2. A **Meta app** to own the Instagram API product (next section).

> A *personal* Instagram account can't use content publishing. If connect
> succeeds but publishing fails with a permissions error, the account is likely
> still personal — switch it to Business/Creator.

---

## 1. Create the Meta app

1. Go to **developers.facebook.com → My Apps → Create App**.
2. Use case: choose one that offers **Instagram** (e.g. "Other" → **Business**),
   then add the **Instagram** product.
3. You do **not** need the App ID/Secret from *Settings → Basic* for this flow —
   you'll use the **Instagram app ID/secret** from the Instagram product (§2).

## 2. Add the Instagram product → API setup with Instagram login

1. In the app, add the **Instagram** product.
2. Open **Instagram → API setup with Instagram login**.
3. Under **"3. Set up Instagram business login"** you'll find the
   **Instagram app ID** and **Instagram app secret** — these become
   `INSTAGRAM_APP_ID` / `INSTAGRAM_APP_SECRET`.

   > ⚠️ These are **not** the Facebook App ID/Secret on *Settings → Basic*, and
   > they are **not** the Instagram profile *embed* HTML. Copy them from the
   > Instagram product's "API setup with Instagram login" screen.

## 3. Configure OAuth redirect

Still in **Instagram → API setup with Instagram login → Business login settings**:

- **OAuth redirect URIs** → add the **bare** function URL (no query string — our
  callback is detected by the `?code` param Instagram appends):

  | Environment | Redirect URI |
  |---|---|
  | Hosted Supabase | `https://<project-ref>.functions.supabase.co/connect-social` |
  | Local (via tunnel) | `https://<your-tunnel>/functions/v1/connect-social` |

  This exact string is also your `CONNECT_REDIRECT_URI`.

> **Local testing note:** Instagram requires an **HTTPS** redirect URI — raw
> `http://localhost` won't work. Easiest paths:
> 1. Test against the **hosted** Supabase project, or
> 2. Put a tunnel (e.g. `cloudflared` / `ngrok`) in front of local
>    `supabase functions serve` and use the HTTPS tunnel URL.

## 4. Permissions / scopes

The code requests these Instagram-Login scopes (`connect-social/index.ts → SCOPES`):

```
instagram_business_basic
instagram_business_content_publish   <- gated, needs App Review for production
```

- **Development mode:** works immediately for Instagram accounts you add as
  **Instagram testers** (Instagram → API setup with Instagram login → add
  testers; the IG account must accept the invite in its IG app under
  Settings → Apps and websites → Tester invites). Great for testing.
- **Production (any user):** submit **App Review** for
  `instagram_business_content_publish` and switch the app to **Live**. Start
  this early — review takes time (this is the MVP gate noted in CLAUDE.md).

---

## 5. Put the keys in & deploy

### a. Fill the env file
```bash
cp supabase/functions/.env.example supabase/functions/.env
# then edit supabase/functions/.env:
#   INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET   (from §2)
#   CONNECT_REDIRECT_URI = the exact redirect URI from §3
#   APP_URL              = your front-end origin (e.g. http://localhost:3000)
#   CRON_SECRET          = any long random string (also used to sign OAuth state)
#   ANTHROPIC_API_KEY    = for caption generation
```
Generate a `CRON_SECRET`: `openssl rand -hex 32` (or any 32+ char random string).

### b. Push secrets to the hosted project
```bash
# Option 1: the helper script (reads supabase/functions/.env)
bash scripts/set-supabase-secrets.sh
#   or on Windows PowerShell:
pwsh scripts/set-supabase-secrets.ps1

# Option 2: manually, one at a time
supabase secrets set INSTAGRAM_APP_ID=... INSTAGRAM_APP_SECRET=... CRON_SECRET=... \
  CONNECT_REDIRECT_URI=... APP_URL=... ANTHROPIC_API_KEY=...
```
`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are injected automatically in the
hosted runtime — do **not** set them as secrets.

### c. Deploy the functions
```bash
supabase functions deploy connect-social   --no-verify-jwt
supabase functions deploy dispatch-due-posts --no-verify-jwt
supabase functions deploy publish-post
supabase functions deploy process-images
supabase functions deploy generate-content
```
(`_shared/` is bundled into each function automatically.)

### d. Wire the publish cron (one time, in SQL)
Run in the Supabase SQL editor so pg_cron can reach the dispatcher:
```sql
alter database postgres
  set app.settings.functions_url = 'https://<project-ref>.functions.supabase.co';
alter database postgres
  set app.settings.cron_secret   = '<same value as CRON_SECRET>';
```
The job (from migration `0004_dispatch_cron.sql`) runs every minute and is a
no-op until `functions_url` is set.

---

## 6. Test the flow

1. Sign in to UPost, open the sidebar → **Channels → Instagram → click to
   connect**. You're redirected to **instagram.com**, approve, and land back on
   **Brand kit** with a *"Connected instagram"* notice.
   - Verify a row appears in `social_accounts` (platform `instagram`,
     `external_id` = your IG user id).
2. Create a listing → upload a photo → **Regenerate** (caption) → **Schedule**
   for a minute from now.
3. Within ~1 minute the cron dispatches it; the schedule entry flips
   `scheduled → publishing → published`, and the post appears on Instagram.
   - To test publishing **immediately** without waiting for cron, POST to
     `publish-post` with `{ "scheduleEntryId": "<id>" }` and your user JWT.

---

## 7. Local serve (optional)

```bash
supabase functions serve --env-file supabase/functions/.env
```
Use a tunnel for the redirect URI (see §3 note). For the cron locally, you can
invoke the dispatcher by hand:
```bash
curl -X POST http://127.0.0.1:54321/functions/v1/dispatch-due-posts \
  -H "x-cron-secret: <CRON_SECRET>"
```

---

## 8. Go-live checklist (this project)

Concrete steps for the `ehwkrzbzlwlfbjdbpagh` project. Run from a machine with
network access. `CONNECT_REDIRECT_URI` is staged in `supabase/functions/.env`;
the Instagram app ID/secret are in `.env.keys`.

**1. Push function secrets** (sends Cloudinary + `CONNECT_REDIRECT_URI`):
```bash
pwsh scripts/set-supabase-secrets.ps1     # or: bash scripts/set-supabase-secrets.sh
```

**2. Verify all required secrets exist:**
```bash
supabase secrets list --project-ref ehwkrzbzlwlfbjdbpagh
```
Expect: `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `CONNECT_REDIRECT_URI`,
`CRON_SECRET`, `ANTHROPIC_API_KEY`, `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET`.
→ If `CRON_SECRET` is missing, set it AND keep the cron in sync:
```bash
supabase secrets set CRON_SECRET=<32+ random hex, e.g. openssl rand -hex 32>
```
```sql
alter database postgres set app.settings.functions_url = 'https://ehwkrzbzlwlfbjdbpagh.functions.supabase.co';
alter database postgres set app.settings.cron_secret   = '<same value as CRON_SECRET>';
```

**3. Register the redirect in Meta** — Instagram → API setup with Instagram
login → Business login settings → OAuth redirect URIs, exactly:
```
https://ehwkrzbzlwlfbjdbpagh.functions.supabase.co/connect-social
```

**4. Deploy functions & migrations:**
```bash
supabase functions deploy        # deploys all; connect-social & dispatch-due-posts
                                 # pick up verify_jwt=false from config.toml
supabase db push                 # applies migrations 0002–0006
```

**5. Confirm config is live** — should return **401** (config OK, no user token),
not **501** (a secret is missing) or **000/404** (not deployed):
```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST \
  "https://ehwkrzbzlwlfbjdbpagh.functions.supabase.co/connect-social?action=start&platform=instagram" \
  -H "Authorization: Bearer x"
```

**6. End-to-end:** sign in → sidebar **Channels → Instagram → connect** (the IG
account must be **Business/Creator** and added as an app **tester** while the app
is in dev mode) → create a listing → upload a photo → **Regenerate** → **Schedule**
a minute out → the cron publishes it (status `scheduled → publishing → published`).

> Ready when step 5 returns **401** and step 2 lists all six secrets.

---

## Key → variable cheat sheet

| Instagram / value | Variable | Where it goes |
|---|---|---|
| Instagram app ID | `INSTAGRAM_APP_ID` | function secret |
| Instagram app secret | `INSTAGRAM_APP_SECRET` | function secret |
| OAuth Redirect URI | `CONNECT_REDIRECT_URI` | function secret **and** Instagram business login settings (must match) |
| Front-end origin | `APP_URL` | function secret |
| Random 32+ chars | `CRON_SECRET` | function secret **and** `app.settings.cron_secret` |
| Anthropic key | `ANTHROPIC_API_KEY` | function secret |
