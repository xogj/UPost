// Shared publishing core. Used by both publish-post (user-triggered, one entry)
// and dispatch-due-posts (cron, every due entry) so the Graph API logic lives
// in exactly one place. Runtime: Deno. Plain JavaScript, no types.
//
// Publishing is adapter-based: add a platform by adding an entry to PUBLISHERS —
// do not branch on platform anywhere else.

import { cloudinaryEnv, deliveryUrl, isCloudinaryKey, publicIdFromKey } from './cloudinary.ts';

const GRAPH_VERSION = Deno.env.get('GRAPH_API_VERSION') ?? 'v21.0';
// Direct Instagram API (Instagram Login) is served from graph.instagram.com.
// The version segment is optional there; include it for stability.
const IG_GRAPH_BASE = `https://graph.instagram.com/${GRAPH_VERSION}`;

// POST helper for a Graph host. Form-encodes params and throws on error.
async function graphPost(base, path, params) {
  const body = new URLSearchParams(params);
  const res = await fetch(`${base}/${path}`, { method: 'POST', body });
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || JSON.stringify(data);
    throw new Error(`Graph API ${res.status}: ${msg}`);
  }
  return data;
}

// GET helper for a Graph host (query-string params).
async function graphGet(base, path, params) {
  const qs = new URLSearchParams(params);
  const res = await fetch(`${base}/${path}?${qs}`);
  const data = await res.json();
  if (!res.ok) {
    const msg = data?.error?.message || JSON.stringify(data);
    throw new Error(`Graph API ${res.status}: ${msg}`);
  }
  return data;
}

// A media container isn't immediately publishable — Instagram processes it
// async. Poll status_code until FINISHED before calling media_publish, so a
// large image or carousel doesn't fail with the transient "not ready" error.
async function waitForContainer(base, containerId, accessToken, maxWaitMs = 30000) {
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    const info = await graphGet(base, containerId, {
      fields: 'status_code',
      access_token: accessToken,
    });
    if (info.status_code === 'FINISHED') return;
    if (info.status_code === 'ERROR') {
      throw new Error(`media container ${containerId} processing errored`);
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`media container ${containerId} not ready after ${maxWaitMs}ms`);
}

// One publisher per platform — the "adapter behind a shared interface" seam.
// Each receives { caption, imageUrls, accessToken, accountId } and returns the
// platform's published media id.
export const PUBLISHERS = {
  // Instagram Content Publishing via the DIRECT Instagram API (Instagram Login).
  // accountId = the IG user id; accessToken = that user's long-lived token.
  // Two-step: create media container(s) → publish.
  // https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/content-publishing
  instagram: async ({ caption, imageUrls, accessToken, accountId }) => {
    if (!imageUrls.length) throw new Error('no images to publish');
    const ig = (path, params) => graphPost(IG_GRAPH_BASE, path, params);

    let creationId;
    if (imageUrls.length === 1) {
      const container = await ig(`${accountId}/media`, {
        image_url: imageUrls[0],
        caption,
        access_token: accessToken,
      });
      creationId = container.id;
    } else {
      const children = [];
      for (const url of imageUrls) {
        const child = await ig(`${accountId}/media`, {
          image_url: url,
          is_carousel_item: 'true',
          access_token: accessToken,
        });
        children.push(child.id);
      }
      const parent = await ig(`${accountId}/media`, {
        media_type: 'CAROUSEL',
        children: children.join(','),
        caption,
        access_token: accessToken,
      });
      creationId = parent.id;
    }

    // Wait for the container to finish processing before publishing.
    await waitForContainer(IG_GRAPH_BASE, creationId, accessToken);

    const published = await ig(`${accountId}/media_publish`, {
      creation_id: creationId,
      access_token: accessToken,
    });
    return published.id;
  },
};

// Publish a single schedule entry. Resolves the team's connected account,
// signs the post's media, calls the platform adapter, and records the outcome
// on both schedule_entries and posts. Marks the entry 'publishing' before the
// network call (so a concurrent run won't double-publish) and 'failed' with the
// error message on any throw. Returns the external media id.
//
// `supabase` must be a service-role client (this bypasses RLS); the caller is
// responsible for authorizing the request before invoking this.
export async function runPublish(supabase, scheduleEntryId) {
  const { data: entry, error } = await supabase
    .from('schedule_entries')
    .select('*, posts(*, listings(team_id))')
    .eq('id', scheduleEntryId)
    .single();
  if (error || !entry) throw new Error('schedule entry not found');

  const publisher = PUBLISHERS[entry.platform];
  if (!publisher) throw new Error(`no publisher for ${entry.platform}`);

  const post = entry.posts;
  if (!post) throw new Error('post not found for schedule entry');
  const ownerTeamId = post.listings?.team_id;
  if (!ownerTeamId) throw new Error('listing/team not found for post');

  // Atomically claim the entry so a concurrent dispatch — or a manual trigger
  // racing the cron — can't double-publish. The UPDATE only matches a still-
  // publishable row; whoever loses the race gets zero rows back and bails
  // before touching the Graph API.
  const { data: claimed } = await supabase
    .from('schedule_entries')
    .update({ status: 'publishing' })
    .eq('id', scheduleEntryId)
    .in('status', ['scheduled', 'failed'])
    .select('id');
  if (!claimed?.length) {
    throw new Error('schedule entry already in progress or not publishable');
  }

  try {
    // social_accounts are per-user, so resolve via the team's members.
    const { data: members } = await supabase.from('profiles').select('id').eq('team_id', ownerTeamId);
    const userIds = (members ?? []).map((m) => m.id);

    const { data: account } = await supabase
      .from('social_accounts')
      .select('external_id, access_token, expires_at')
      .in('user_id', userIds.length ? userIds : ['00000000-0000-0000-0000-000000000000'])
      .eq('platform', entry.platform)
      .maybeSingle();
    if (!account) throw new Error(`no connected ${entry.platform} account for team`);
    // Fail fast with an actionable message instead of a raw Graph 190 if the
    // stored token is already past its expiry.
    if (account.expires_at && new Date(account.expires_at).getTime() <= Date.now()) {
      throw new Error(`${entry.platform} access token has expired — reconnect the account in Settings`);
    }

    // Resolve each image key to a public URL the platform can fetch.
    //  - Cloudinary keys ("cld:<public_id>") → public, optimized delivery URL.
    //  - Legacy Supabase Storage keys → signed URL from the private bucket.
    const cld = cloudinaryEnv();
    const imageUrls = [];
    for (const key of post.image_keys ?? []) {
      if (isCloudinaryKey(key)) {
        if (!cld) throw new Error('Cloudinary not configured but post has Cloudinary media');
        imageUrls.push(deliveryUrl(cld.cloudName, publicIdFromKey(key)));
        continue;
      }
      const { data: signed, error: signErr } = await supabase.storage
        .from('listing-media')
        .createSignedUrl(key, 3600);
      if (signErr || !signed) throw new Error(`could not sign media ${key}`);
      imageUrls.push(signed.signedUrl);
    }

    const caption = [post.caption, (post.hashtags ?? []).join(' ')].filter(Boolean).join('\n\n');

    const externalId = await publisher({
      caption,
      imageUrls,
      accessToken: account.access_token,
      accountId: account.external_id,
    });

    await supabase
      .from('schedule_entries')
      .update({
        status: 'published',
        published_at: new Date().toISOString(),
        external_id: externalId,
        error: null,
      })
      .eq('id', scheduleEntryId);
    await supabase.from('posts').update({ status: 'published' }).eq('id', post.id);

    return externalId;
  } catch (e) {
    await supabase
      .from('schedule_entries')
      .update({ status: 'failed', error: e.message })
      .eq('id', scheduleEntryId);
    throw e;
  }
}

// Team that owns a schedule entry — used by publish-post to authorize the user
// before delegating to runPublish.
export async function scheduleEntryTeam(supabase, scheduleEntryId) {
  const { data } = await supabase
    .from('schedule_entries')
    .select('posts(listings(team_id))')
    .eq('id', scheduleEntryId)
    .maybeSingle();
  return data?.posts?.listings?.team_id ?? null;
}
