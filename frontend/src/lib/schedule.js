import { supabase } from './supabase.js';

// Schedule entries drive the content calendar. RLS scopes them to the
// caller's team via the post -> listing -> team chain.

// Fetch entries within [from, to] (ISO strings), newest listing context joined.
export async function getScheduleEntries(from, to) {
  let q = supabase
    .from('schedule_entries')
    .select('id, platform, scheduled_at, status, posts(caption, listings(address))')
    .order('scheduled_at', { ascending: true });
  if (from) q = q.gte('scheduled_at', from);
  if (to) q = q.lte('scheduled_at', to);
  const { data, error } = await q;
  if (error) throw error;
  return data;
}
