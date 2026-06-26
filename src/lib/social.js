import { supabase } from './supabase.js';
import api from './api.js';

// Connected social accounts for the signed-in user. RLS restricts this to the
// caller's own rows (social_accounts.user_id = auth.uid()).
export async function getConnectedAccounts() {
  const { data, error } = await supabase
    .from('social_accounts')
    .select('id, platform, external_id, expires_at, created_at');
  if (error) throw error;
  return data;
}

// Kick off the OAuth flow: ask the Edge Function for Meta's authorize URL, then
// send the browser there. Meta redirects back to the function's callback, which
// finishes the connection and returns to /settings/brand.
export async function startConnect(platform = 'instagram') {
  const { data } = await api.post(
    `/connect-social?action=start&platform=${encodeURIComponent(platform)}`,
  );
  if (!data?.url) throw new Error('Could not start the connection.');
  window.location.href = data.url;
}

export async function disconnect(platform) {
  const { error } = await supabase.from('social_accounts').delete().eq('platform', platform);
  if (error) throw error;
}
