// Supabase Edge Function — connect an Instagram account (Instagram Login / the
// "Instagram API with Instagram Login" / direct API).
// Runtime: Deno. Plain JavaScript, no types.
//
// This is the DIRECT Instagram flow (graph.instagram.com) — not Facebook Login
// through a Page. The user authorizes on instagram.com, we exchange the code
// for a long-lived Instagram user token, and store { external_id = ig user id,
// access_token = long-lived token }. publish-post uses those against
// graph.instagram.com.
//
// Two actions on one endpoint:
//   POST ?action=start   (Authorization: Bearer <user JWT>)
//       -> returns { url } to send the browser to Instagram's authorize dialog.
//   GET  ?code=…&state=…   (Instagram redirects the browser here — no `action`)
//       -> exchanges the code, upserts social_accounts, then 302s back to app.
// The callback is recognized by the presence of ?code/?error, so the registered
// redirect URI is the bare function URL (CONNECT_REDIRECT_URI, no query string).
//
// verify_jwt is disabled for this function (see config.toml): the callback has
// no user JWT, so trust is established by the signed `state` instead.
//
// Deploy:  supabase functions deploy connect-social --no-verify-jwt
// Secrets: INSTAGRAM_APP_ID, INSTAGRAM_APP_SECRET, CONNECT_REDIRECT_URI,
//          APP_URL, and OAUTH_STATE_SECRET (used to sign the OAuth state;
//          falls back to CRON_SECRET if unset, but keep them separate).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { signState, verifyState } from '../_shared/oauth.ts';
import { corsHeaders } from '../_shared/cors.ts';

const AUTHORIZE = 'https://www.instagram.com/oauth/authorize';
const TOKEN_URL = 'https://api.instagram.com/oauth/access_token'; // short-lived
const GRAPH = 'https://graph.instagram.com'; // long-lived exchange + API

// Instagram Login scopes. instagram_business_content_publish is the gated
// permission that requires Meta App Review for production use.
const SCOPES = ['instagram_business_basic', 'instagram_business_content_publish'];

function svc() {
  return createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
}

// Exchange the auth code for a SHORT-LIVED token (+ the IG user id).
// This endpoint expects form-encoded POST and returns { access_token, user_id }.
async function exchangeCode(appId, appSecret, redirectUri, code) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
      code,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data?.error_message || data?.error?.message || `token exchange failed (${res.status})`);
  }
  return { token: data.access_token, userId: String(data.user_id) };
}

// Exchange a short-lived token for a LONG-LIVED one (~60 days).
async function exchangeLongLived(appSecret, shortToken) {
  const qs = new URLSearchParams({
    grant_type: 'ig_exchange_token',
    client_secret: appSecret,
    access_token: shortToken,
  });
  const res = await fetch(`${GRAPH}/access_token?${qs}`);
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data?.error?.message || `long-lived exchange failed (${res.status})`);
  }
  return { token: data.access_token, expiresIn: data.expires_in ?? null };
}

const SUPPORTED = new Set(['instagram']);

Deno.serve(async (req) => {
  const cors = corsHeaders(req, 'POST, GET, OPTIONS');
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = new URL(req.url);
  const action = url.searchParams.get('action');

  const appId = Deno.env.get('INSTAGRAM_APP_ID');
  const appSecret = Deno.env.get('INSTAGRAM_APP_SECRET');
  const redirectUri = Deno.env.get('CONNECT_REDIRECT_URI');
  // Dedicated secret for signing the OAuth `state`. Falls back to CRON_SECRET
  // for backward compatibility, but the two should be separate secrets so a leak
  // of one does not compromise the other (set OAUTH_STATE_SECRET in production).
  const stateSecret = Deno.env.get('OAUTH_STATE_SECRET') ?? Deno.env.get('CRON_SECRET');
  const appUrl = Deno.env.get('APP_URL') ?? 'http://localhost:3000';

  if (!appId || !appSecret || !redirectUri || !stateSecret) {
    return json(
      {
        error:
          'Social connect is not configured (INSTAGRAM_APP_ID/SECRET, CONNECT_REDIRECT_URI, OAUTH_STATE_SECRET).',
      },
      501,
    );
  }

  // Instagram redirects the browser back to this same endpoint with ?code (or
  // ?error) and no `action`. Detecting the callback by those params lets the
  // registered redirect URI be the bare function URL (matched exactly).
  const isCallback = url.searchParams.has('code') || url.searchParams.has('error');

  // ---- start: hand the browser an Instagram authorize URL ----
  if (action === 'start' && !isCallback) {
    const platform = url.searchParams.get('platform') || 'instagram';
    if (!SUPPORTED.has(platform)) return json({ error: `unsupported platform: ${platform}` }, 400);

    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'unauthorized' }, 401);
    const supabase = svc();
    const {
      data: { user } = {},
      error,
    } = await supabase.auth.getUser(token);
    if (error || !user) return json({ error: 'unauthorized' }, 401);

    const state = await signState(stateSecret, { userId: user.id, platform });
    const authorize = `${AUTHORIZE}?${new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: SCOPES.join(','),
      state,
    })}`;
    return json({ url: authorize });
  }

  // ---- callback: Instagram redirected back with ?code & ?state ----
  if (isCallback) {
    const back = (status, msg) =>
      Response.redirect(`${appUrl}/settings/brand?${new URLSearchParams({ [status]: msg })}`, 302);

    // Instagram sends ?error / ?error_description when the user denies access.
    // Do NOT reflect the raw value back into the app UI — an attacker can craft a
    // callback URL with an arbitrary error_description to display a misleading
    // (phishing) message. Collapse any provider error to one fixed string.
    const denied = url.searchParams.has('error_description') || url.searchParams.has('error');
    if (denied) return back('connect_error', 'Instagram authorization was denied or failed.');

    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    if (!code || !state) return back('connect_error', 'missing code/state');

    let payload;
    try {
      payload = await verifyState(stateSecret, state);
    } catch (e) {
      return back('connect_error', e.message);
    }

    try {
      // Instagram appends "#_" to the redirect; the code itself is clean here
      // because we read it from the query, but strip a trailing #_ just in case.
      const cleanCode = code.replace(/#_$/, '');

      // 1) code -> short-lived token (+ ig user id)
      const short = await exchangeCode(appId, appSecret, redirectUri, cleanCode);
      // 2) short -> long-lived token (~60 days)
      const long = await exchangeLongLived(appSecret, short.token);

      const expiresAt = long.expiresIn ? new Date(Date.now() + long.expiresIn * 1000).toISOString() : null;

      const supabase = svc();
      const { error: upErr } = await supabase.from('social_accounts').upsert(
        {
          user_id: payload.userId,
          platform: payload.platform,
          external_id: short.userId, // IG user id — the account we publish to
          access_token: long.token,
          expires_at: expiresAt,
        },
        { onConflict: 'user_id,platform' },
      );
      if (upErr) throw new Error(upErr.message);

      return back('connected', payload.platform);
    } catch (e) {
      return back('connect_error', e.message);
    }
  }

  return json({ error: 'unknown action' }, 400);
});
