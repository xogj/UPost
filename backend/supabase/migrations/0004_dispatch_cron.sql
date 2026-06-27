-- ============================================================
-- Scheduled-post dispatch (cron)
-- Every minute, ask the dispatch-due-posts Edge Function to publish any
-- schedule_entries that have come due. The function does the Graph API work;
-- this just pokes it on a timer via pg_net.
--
-- The operator must point the job at the deployment and secret once:
--   alter database postgres
--     set app.settings.functions_url = 'https://<project-ref>.functions.supabase.co';
--   alter database postgres
--     set app.settings.cron_secret = '<same value as the CRON_SECRET function secret>';
-- Until app.settings.functions_url is set, the job is a no-op (it skips the
-- HTTP call), so this migration is safe to apply before configuration.
-- ============================================================

-- Speeds up the "due entries" lookup the dispatcher runs each minute.
create index if not exists schedule_entries_due_idx
  on schedule_entries (status, scheduled_at);

-- pg_cron / pg_net may not be available in every environment (e.g. a bare local
-- Postgres). Guard so `db reset` still succeeds where they're missing.
do $$
begin
  create extension if not exists pg_cron;
  create extension if not exists pg_net;
exception when others then
  raise notice 'pg_cron/pg_net unavailable, skipping dispatch cron: %', sqlerrm;
  return;
end $$;

do $$
begin
  perform cron.unschedule('dispatch-due-posts');
exception when others then
  null; -- not scheduled yet
end $$;

do $$
begin
  perform cron.schedule(
    'dispatch-due-posts',
    '* * * * *',
    $cron$
      select net.http_post(
        url := current_setting('app.settings.functions_url', true) || '/dispatch-due-posts',
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'x-cron-secret', current_setting('app.settings.cron_secret', true)
        ),
        body := '{}'::jsonb
      )
      where coalesce(current_setting('app.settings.functions_url', true), '') <> '';
    $cron$
  );
exception when others then
  raise notice 'could not schedule dispatch-due-posts: %', sqlerrm;
end $$;
