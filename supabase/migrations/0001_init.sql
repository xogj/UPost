-- ============================================================
-- UPost initial schema
-- Mirrors the data model in PRODUCT_SPEC.md §7.
-- Auth is handled by Supabase (auth.users); app rows reference it.
-- ============================================================

-- ---- Enums ----
create type listing_status as enum ('draft', 'active', 'sold', 'archived');
create type image_status   as enum ('uploaded', 'processing', 'ready', 'failed');
create type post_format    as enum ('single', 'carousel', 'story', 'reel');
create type post_status     as enum ('draft', 'approved', 'scheduled', 'published', 'failed');
create type schedule_status as enum ('scheduled', 'publishing', 'published', 'failed', 'cancelled');
create type platform        as enum ('instagram', 'facebook', 'twitter', 'tiktok');

-- ---- Teams & membership ----
create table teams (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  created_at timestamptz not null default now()
);

-- A profile row per auth user, optionally belonging to a team.
create table profiles (
  id       uuid primary key references auth.users (id) on delete cascade,
  team_id  uuid references teams (id) on delete set null,
  name     text,
  role     text not null default 'agent', -- owner | agent | assistant
  created_at timestamptz not null default now()
);

-- ---- Brand kit (one per team) ----
create table brand_kits (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null unique references teams (id) on delete cascade,
  logo_url   text,
  primary_color   text,
  secondary_color text,
  font_family text,
  contact    jsonb,
  disclaimer text,
  updated_at timestamptz not null default now()
);

-- ---- Listings / campaigns ----
create table listings (
  id         uuid primary key default gen_random_uuid(),
  team_id    uuid not null references teams (id) on delete cascade,
  address    text not null,
  price      integer,        -- cents
  beds       integer,
  baths      numeric,
  sqft       integer,
  highlights text[] not null default '{}',
  status     listing_status not null default 'draft',
  created_at timestamptz not null default now()
);

-- ---- Images ----
create table images (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references listings (id) on delete cascade,
  original_key text not null,   -- storage object key (untouched upload)
  edited_key   text,            -- storage object key (processed)
  width        integer,
  height       integer,
  status       image_status not null default 'uploaded',
  error        text,
  created_at   timestamptz not null default now()
);

-- ---- Posts / creatives ----
create table posts (
  id         uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings (id) on delete cascade,
  caption    text,
  hashtags   text[] not null default '{}',
  format     post_format not null default 'single',
  image_keys text[] not null default '{}',
  status     post_status not null default 'draft',
  created_at timestamptz not null default now()
);

-- ---- Schedule entries ----
create table schedule_entries (
  id           uuid primary key default gen_random_uuid(),
  post_id      uuid not null references posts (id) on delete cascade,
  platform     platform not null,
  scheduled_at timestamptz not null,
  status       schedule_status not null default 'scheduled',
  published_at timestamptz,
  external_id  text,
  error        text,
  created_at   timestamptz not null default now()
);

-- ---- Connected social accounts ----
create table social_accounts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  platform      platform not null,
  external_id   text not null,
  access_token  text not null,
  refresh_token text,
  expires_at    timestamptz,
  created_at    timestamptz not null default now(),
  unique (user_id, platform)
);

-- ============================================================
-- Row Level Security: a user can only see rows for their team.
-- ============================================================
alter table profiles         enable row level security;
alter table teams            enable row level security;
alter table brand_kits       enable row level security;
alter table listings         enable row level security;
alter table images           enable row level security;
alter table posts            enable row level security;
alter table schedule_entries enable row level security;
alter table social_accounts  enable row level security;

-- Helper: the caller's team id.
create or replace function current_team_id() returns uuid
language sql stable security definer set search_path = public as $$
  select team_id from profiles where id = auth.uid()
$$;

create policy "own profile" on profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "own team" on teams
  for select using (id = current_team_id());

create policy "team brand kit" on brand_kits
  for all using (team_id = current_team_id()) with check (team_id = current_team_id());

create policy "team listings" on listings
  for all using (team_id = current_team_id()) with check (team_id = current_team_id());

create policy "team images" on images
  for all using (listing_id in (select id from listings where team_id = current_team_id()))
  with check (listing_id in (select id from listings where team_id = current_team_id()));

create policy "team posts" on posts
  for all using (listing_id in (select id from listings where team_id = current_team_id()))
  with check (listing_id in (select id from listings where team_id = current_team_id()));

create policy "team schedules" on schedule_entries
  for all using (post_id in (
    select p.id from posts p join listings l on l.id = p.listing_id
    where l.team_id = current_team_id()))
  with check (post_id in (
    select p.id from posts p join listings l on l.id = p.listing_id
    where l.team_id = current_team_id()));

create policy "own social accounts" on social_accounts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
