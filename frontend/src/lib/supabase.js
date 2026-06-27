import { createClient } from '@supabase/supabase-js';

// Browser Supabase client. Uses the public anon key (safe to ship) and
// persists the auth session. Row Level Security on the database is what
// actually protects data — see supabase/migrations.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // Helps during setup; the app still loads so you can see the UI.
  console.warn('Supabase env not set — copy .env.example to .env and fill it in.');
}

export const supabase = createClient(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});
