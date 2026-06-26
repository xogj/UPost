-- ============================================================
-- Auth bootstrap
-- When a new auth user is created, give them a team, a profile
-- (linked to that team, role 'owner'), and an empty brand kit.
-- Without this, current_team_id() returns null and every RLS
-- policy denies access — a freshly signed-up user would see nothing.
--
-- Optional signup metadata (passed as options.data from the client):
--   team_name  -> the new team's name
--   name       -> the user's display name
-- ============================================================

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_team_id uuid;
begin
  insert into teams (name)
  values (coalesce(nullif(new.raw_user_meta_data ->> 'team_name', ''), 'My Team'))
  returning id into new_team_id;

  insert into profiles (id, team_id, name, role)
  values (
    new.id,
    new_team_id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    'owner'
  );

  insert into brand_kits (team_id)
  values (new_team_id);

  return new;
end;
$$;

-- Fire once per newly inserted auth user.
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
