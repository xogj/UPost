-- ============================================================
-- Performance indexes + brand_kits.updated_at auto-touch
-- The RLS policies on images/posts/schedule_entries chain through
-- listings.team_id, and several reads filter by listing_id. Postgres indexes
-- the primary key automatically but NOT foreign-key columns, so add them to
-- avoid sequential scans as the tables grow. Also auto-maintain
-- brand_kits.updated_at instead of relying on every writer to set it.
-- ============================================================

create index if not exists listings_team_id_idx       on listings (team_id);
create index if not exists images_listing_id_idx       on images (listing_id);
create index if not exists posts_listing_id_idx         on posts (listing_id);
create index if not exists schedule_entries_post_id_idx on schedule_entries (post_id);

-- Keep brand_kits.updated_at current on every UPDATE (portable; no extension).
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists brand_kits_set_updated_at on brand_kits;
create trigger brand_kits_set_updated_at
  before update on brand_kits
  for each row execute function public.set_updated_at();
