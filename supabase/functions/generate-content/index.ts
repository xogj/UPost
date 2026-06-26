// Supabase Edge Function — content generation.
// Runtime: Deno (Supabase's serverless runtime). Plain JavaScript, no types.
// Reads a listing's details (and the team's brand kit) and generates a caption
// + hashtags with Claude, then writes a draft `posts` row for agent review.
//
// Deploy:  supabase functions deploy generate-content
// Secrets: supabase secrets set ANTHROPIC_API_KEY=...

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { isUuid } from '../_shared/validate.ts';
import { corsHeaders } from '../_shared/cors.ts';

// Captions are a lightweight task; the project defaults to Sonnet for cost
// (see CLAUDE.md). Override per-environment with the CAPTION_MODEL secret.
const CAPTION_MODEL = Deno.env.get('CAPTION_MODEL') ?? 'claude-sonnet-4-6';
const ANTHROPIC_VERSION = '2023-06-01';

// Resolves the calling user's team from their JWT (sent by src/lib/api.js).
// Returns the team_id, or null when the caller is not an authenticated user —
// the public anon/publishable key is not a user JWT and yields null. Used to
// stop any holder of the public key from acting on another team's data.
async function callerTeamId(supabase, req) {
  const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const {
    data: { user } = {},
    error,
  } = await supabase.auth.getUser(token);
  if (error || !user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('team_id')
    .eq('id', user.id)
    .maybeSingle();
  return profile?.team_id ?? null;
}

// Structured-output schema — guarantees the model returns parseable JSON in the
// exact shape we insert into `posts`, so we never string-parse a freeform reply.
const CONTENT_SCHEMA = {
  type: 'object',
  properties: {
    caption: {
      type: 'string',
      description: 'Engaging Instagram caption for the listing. No hashtags here.',
    },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
      description: '5–10 relevant hashtags, each starting with #.',
    },
  },
  required: ['caption', 'hashtags'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = [
  'You are a social media copywriter for real estate agents.',
  'Write a single Instagram caption that markets the listing: lead with the',
  'most compelling detail, keep it concise and scannable, and end with a clear',
  'call to action (e.g. book a showing / DM for details). Do not invent facts',
  'that are not provided. Keep the tone warm and professional, not hypey.',
  'Return hashtags separately — do not put them in the caption.',
].join(' ');

// Human-readable listing brief for the prompt. Skips fields the agent left blank.
function listingBrief(listing, brand) {
  const lines = [`Address: ${listing.address}`];
  if (typeof listing.price === 'number')
    lines.push(`Price: $${(listing.price / 100).toLocaleString('en-US')}`);
  if (listing.beds != null) lines.push(`Bedrooms: ${listing.beds}`);
  if (listing.baths != null) lines.push(`Bathrooms: ${listing.baths}`);
  if (listing.sqft != null)
    lines.push(`Size: ${listing.sqft.toLocaleString('en-US')} sqft`);
  if (Array.isArray(listing.highlights) && listing.highlights.length)
    lines.push(`Highlights: ${listing.highlights.join(', ')}`);
  // The disclaimer is team-editable free text that gets embedded in the prompt,
  // so it's a prompt-injection surface. Cap its length to bound how much
  // instruction-like text a team member can inject (only affects that team's
  // own captions, but keeps generation predictable).
  if (brand?.disclaimer) {
    const disclaimer = String(brand.disclaimer).slice(0, 300);
    lines.push(`Required disclaimer to append: ${disclaimer}`);
  }
  return lines.join('\n');
}

// Calls the Anthropic Messages API and returns the parsed {caption, hashtags}.
async function generateCaption(apiKey, listing, brand) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': ANTHROPIC_VERSION,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: CAPTION_MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      output_config: { format: { type: 'json_schema', schema: CONTENT_SCHEMA } },
      messages: [
        {
          role: 'user',
          content: `Write the caption and hashtags for this listing:\n\n${listingBrief(
            listing,
            brand,
          )}`,
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Anthropic API ${res.status}: ${detail}`);
  }

  const data = await res.json();
  // With structured outputs the (single) text block is the JSON document.
  const text = (data.content ?? [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('');
  const parsed = JSON.parse(text);
  return {
    caption: parsed.caption,
    hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags : [],
  };
}

Deno.serve(async (req) => {
  const cors = corsHeaders(req, 'POST, OPTIONS');
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) return json({ error: 'ANTHROPIC_API_KEY not configured' }, 500);

  let listingId;
  try {
    ({ listingId } = await req.json());
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }
  if (!listingId) return json({ error: 'listingId required' }, 400);
  if (!isUuid(listingId)) return json({ error: 'invalid listingId' }, 400);

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  );

  // The function uses the service-role key (bypasses RLS), so it must authorize
  // the caller itself: only a logged-in member of the listing's team may run it.
  const teamId = await callerTeamId(supabase, req);
  if (!teamId) return json({ error: 'unauthorized' }, 401);

  // Server-side paywall: caption generation spends Anthropic tokens, so it must
  // be gated by the team's subscription here — the browser-side isEntitled()
  // check (src/lib/billing.js) is advisory only and trivially bypassed by
  // anyone holding a valid JWT. Mirrors team_is_entitled() in migration 0008.
  const { data: entitled, error: entErr } = await supabase.rpc('team_is_entitled', {
    p_team_id: teamId,
  });
  if (entErr) return json({ error: 'entitlement check failed' }, 500);
  if (!entitled) return json({ error: 'subscription required' }, 402);

  const { data: listing, error } = await supabase
    .from('listings')
    .select('*, images(original_key, edited_key, status)')
    .eq('id', listingId)
    .maybeSingle();
  if (error) return json({ error: `lookup failed: ${error.message}` }, 500);
  if (!listing) return json({ error: 'listing not found' }, 404);
  if (listing.team_id !== teamId) return json({ error: 'forbidden' }, 403);

  // Brand kit is optional; used for the disclaimer if the team set one.
  const { data: brand } = await supabase
    .from('brand_kits')
    .select('disclaimer')
    .eq('team_id', listing.team_id)
    .maybeSingle();

  let caption, hashtags;
  try {
    ({ caption, hashtags } = await generateCaption(apiKey, listing, brand));
  } catch (e) {
    return json({ error: `caption generation failed: ${e.message}` }, 502);
  }

  // Carry over the listing's ready images so the draft post is publish-ready.
  const imageKeys = (listing.images ?? [])
    .filter((img) => img.status !== 'failed')
    .map((img) => img.edited_key || img.original_key)
    .filter(Boolean);

  const { data: post, error: insertErr } = await supabase
    .from('posts')
    .insert({
      listing_id: listingId,
      caption,
      hashtags,
      image_keys: imageKeys,
      format: imageKeys.length > 1 ? 'carousel' : 'single',
      status: 'draft',
    })
    .select()
    .single();
  if (insertErr) return json({ error: insertErr.message }, 500);

  return json({ post, model: CAPTION_MODEL });
});
