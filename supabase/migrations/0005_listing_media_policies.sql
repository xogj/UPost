-- ============================================================
-- listing-media bucket + RLS
-- The private listing-media bucket holds listing photos, keyed as
-- "<listing_id>/<file>". config.toml only creates it for local dev, and a
-- "private" bucket still needs RLS on storage.objects — without policies any
-- authenticated user could read/write another team's photos via the Storage
-- API. Restrict every operation to members of the listing's owning team.
-- (Server-side signed URLs in _shared/publish.ts use the service-role key and
-- bypass these policies, so publishing is unaffected.)
-- ============================================================

insert into storage.buckets (id, name, public)
values ('listing-media', 'listing-media', false)
on conflict (id) do nothing;

-- The first path segment is the listing id; the caller must own that listing.
drop policy if exists "listing media team read" on storage.objects;
create policy "listing media team read" on storage.objects
  for select using (
    bucket_id = 'listing-media'
    and exists (
      select 1 from listings
      where id::text = (storage.foldername(name))[1]
        and team_id = current_team_id()
    )
  );

drop policy if exists "listing media team insert" on storage.objects;
create policy "listing media team insert" on storage.objects
  for insert with check (
    bucket_id = 'listing-media'
    and exists (
      select 1 from listings
      where id::text = (storage.foldername(name))[1]
        and team_id = current_team_id()
    )
  );

drop policy if exists "listing media team update" on storage.objects;
create policy "listing media team update" on storage.objects
  for update using (
    bucket_id = 'listing-media'
    and exists (
      select 1 from listings
      where id::text = (storage.foldername(name))[1]
        and team_id = current_team_id()
    )
  );

drop policy if exists "listing media team delete" on storage.objects;
create policy "listing media team delete" on storage.objects
  for delete using (
    bucket_id = 'listing-media'
    and exists (
      select 1 from listings
      where id::text = (storage.foldername(name))[1]
        and team_id = current_team_id()
    )
  );
