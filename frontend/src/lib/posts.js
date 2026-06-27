import { supabase } from './supabase.js';

// Post (creative) edits and scheduling. RLS scopes posts/schedule_entries to
// the caller's team via the listing chain, so we don't pass team here.

// Parse a free-typed hashtag string ("#open #house, luxury") into a clean
// array without the leading '#'. Stored in posts.hashtags (text[]).
export function parseHashtags(input) {
  if (Array.isArray(input)) return input;
  return String(input || '')
    .split(/[\s,]+/)
    .map((t) => t.replace(/^#+/, '').trim())
    .filter(Boolean);
}

export function formatHashtags(tags) {
  return (tags || []).map((t) => `#${t}`).join(' ');
}

// Posts across the team that can still be scheduled (not yet published),
// with their listing address for labelling. Used by the Calendar picker.
export async function getSchedulablePosts() {
  const { data, error } = await supabase
    .from('posts')
    .select('id, caption, status, format, listings(address)')
    .neq('status', 'published')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data;
}

export async function updatePost(id, patch) {
  const { data, error } = await supabase.from('posts').update(patch).eq('id', id).select().single();
  if (error) throw error;
  return data;
}

export async function approvePost(id) {
  return updatePost(id, { status: 'approved' });
}

// Create one schedule entry per (post, platform). status defaults to
// 'scheduled'; the publish-post Edge Function flips it through publishing ->
// published on a cron. scheduledAt is an ISO string.
export async function schedulePosts(postIds, platform, scheduledAt) {
  const rows = postIds.map((post_id) => ({
    post_id,
    platform,
    scheduled_at: scheduledAt,
    status: 'scheduled',
  }));
  const { data, error } = await supabase.from('schedule_entries').insert(rows).select();
  if (error) throw error;

  // Reflect the scheduled state on the posts themselves.
  await supabase.from('posts').update({ status: 'scheduled' }).in('id', postIds);
  return data;
}
