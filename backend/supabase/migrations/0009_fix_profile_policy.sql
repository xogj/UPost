-- ============================================================
-- Security fix: prevent team-id and role hijacking via profile UPDATE.
--
-- The original "own profile" FOR ALL policy allowed any authenticated user to
-- UPDATE their own profiles row including the team_id and role columns.
-- Because every team-scoped RLS policy resolves the caller's team via
--   current_team_id() = (select team_id from profiles where id = auth.uid())
-- a user who changed their team_id to another team's UUID would instantly gain
-- full read/write access to that team's listings, posts, images, and schedule
-- entries. Privilege escalation via role change is a secondary risk.
--
-- Fix: replace the single FOR ALL policy with three focused policies:
--   SELECT  — unchanged (own row)
--   UPDATE  — own row, but team_id and role must be identical to the stored
--             values (the subquery sees the pre-update snapshot under MVCC,
--             so it always returns the old value)
--   DELETE  — removed (not needed by the app; auth.users ON DELETE CASCADE
--             removes the profile when the Supabase user is deleted)
-- INSERT is intentionally absent: profiles are created only by the
-- handle_new_user() SECURITY DEFINER trigger, never directly by clients.
-- ============================================================

drop policy if exists "own profile" on profiles;

-- Users may read their own profile row.
create policy "own profile select" on profiles
  for select using (id = auth.uid());

-- Users may update display-only fields (currently: name). The WITH CHECK
-- sub-selects read the PRE-UPDATE snapshot, so if the incoming row tries to
-- change team_id or role the check fails and the statement is rejected.
create policy "own profile update" on profiles
  for update
  using (id = auth.uid())
  with check (
    id = auth.uid()
    -- team_id must stay the same as the current stored value
    and team_id is not distinct from (
      select p.team_id from profiles p where p.id = auth.uid()
    )
    -- role must stay the same as the current stored value
    and role is not distinct from (
      select p.role from profiles p where p.id = auth.uid()
    )
  );
