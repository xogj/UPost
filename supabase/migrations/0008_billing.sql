-- Stripe billing.
--
-- One subscription row per team (Stripe customer == team). The stripe-webhook
-- Edge Function (service role) is the ONLY writer; team members may read their
-- own row via RLS. Feature gating in the app keys off `status` + `plan`.

create type subscription_status as enum (
  'trialing',
  'active',
  'past_due',
  'canceled',
  'incomplete',
  'incomplete_expired',
  'unpaid',
  'paused'
);

create table subscriptions (
  team_id                uuid primary key references teams (id) on delete cascade,
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  status                 subscription_status,
  plan                   text,            -- 'creator' | 'studio' | 'team'
  price_id               text,            -- the active Stripe Price
  interval               text,            -- 'month' | 'year'
  current_period_end     timestamptz,
  cancel_at_period_end   boolean not null default false,
  trial_end              timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index on subscriptions (stripe_customer_id);

alter table subscriptions enable row level security;

-- Team members can READ their team's subscription. There are intentionally NO
-- insert/update/delete policies: writes happen only through the service-role
-- webhook, which bypasses RLS. (Mirrors how other server-owned data is handled.)
create policy "team reads subscription" on subscriptions
  for select using (team_id = current_team_id());

-- Convenience: a team is "entitled" while trialing or active (and, for active,
-- not past its period end). Used by app/queries to gate paid features.
create or replace function team_is_entitled(p_team_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1 from subscriptions s
    where s.team_id = p_team_id
      and (
        s.status = 'trialing'
        or (s.status = 'active' and (s.current_period_end is null or s.current_period_end > now()))
      )
  );
$$;
