-- ============================================================
-- Brand assets bucket (team logos)
-- Public-read bucket; writes are restricted to the owning team. Objects are
-- keyed as "<team_id>/<file>", so the first path segment must match the
-- caller's team. (config.toml creates this bucket for local dev; this
-- migration makes it exist in hosted environments too.)
-- ============================================================

insert into storage.buckets (id, name, public)
values ('brand-assets', 'brand-assets', true)
on conflict (id) do nothing;

-- Anyone can read (public bucket / public creatives).
drop policy if exists "brand assets public read" on storage.objects;
create policy "brand assets public read" on storage.objects
  for select using (bucket_id = 'brand-assets');

-- A team member may write only within their own team's folder.
drop policy if exists "brand assets team write" on storage.objects;
create policy "brand assets team write" on storage.objects
  for insert with check (
    bucket_id = 'brand-assets'
    and (storage.foldername(name))[1] = current_team_id()::text
  );

drop policy if exists "brand assets team update" on storage.objects;
create policy "brand assets team update" on storage.objects
  for update using (
    bucket_id = 'brand-assets'
    and (storage.foldername(name))[1] = current_team_id()::text
  );

drop policy if exists "brand assets team delete" on storage.objects;
create policy "brand assets team delete" on storage.objects
  for delete using (
    bucket_id = 'brand-assets'
    and (storage.foldername(name))[1] = current_team_id()::text
  );
