import { supabase } from './supabase.js';

// The signed-in user's profile, joined with their team name. Used by the
// sidebar (name/team) and as the team-scoping anchor.
export async function getMyProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, name, role, team_id, teams(name)')
    .eq('id', user.id)
    .maybeSingle();
  if (error) throw error;
  return data ? { ...data, email: user.email, teamName: data.teams?.name } : null;
}

// Lightweight dashboard counters derived from the real tables. There is no
// analytics table yet, so we surface what we can actually count.
export async function getDashboardStats() {
  const [listings, published, scheduled, failed] = await Promise.all([
    supabase.from('listings').select('id', { count: 'exact', head: true }),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('schedule_entries').select('id', { count: 'exact', head: true }).eq('status', 'scheduled'),
    supabase.from('schedule_entries').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
  ]);
  return {
    listings: listings.count ?? 0,
    published: published.count ?? 0,
    scheduled: scheduled.count ?? 0,
    failed: failed.count ?? 0,
  };
}
