import { supabase } from './supabase.js';
import { currentTeamId } from './listings.js';

// Brand kit: one row per team (see brand_kits in 0001_init.sql). Created
// automatically on signup by the auth-bootstrap trigger, so a read should
// normally find a row; we upsert on save to be safe.

export async function getBrandKit() {
  const teamId = await currentTeamId();
  const { data, error } = await supabase
    .from('brand_kits')
    .select('*')
    .eq('team_id', teamId)
    .maybeSingle();
  if (error) throw error;
  return data; // may be null if the trigger didn't run for legacy users
}

export async function saveBrandKit(patch) {
  const teamId = await currentTeamId();
  const { data, error } = await supabase
    .from('brand_kits')
    .upsert({ team_id: teamId, ...patch, updated_at: new Date().toISOString() }, { onConflict: 'team_id' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

const BRAND_BUCKET = 'brand-assets';

// Upload a team logo to the public brand-assets bucket and return its public
// URL. Keyed as "<team_id>/logo.<ext>" and upserted so re-uploads replace it.
export async function uploadLogo(file) {
  const teamId = await currentTeamId();
  const ext = (file.name?.split('.').pop() || 'png').toLowerCase();
  const key = `${teamId}/logo.${ext}`;
  const { error } = await supabase.storage
    .from(BRAND_BUCKET)
    .upload(key, file, { contentType: file.type, upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from(BRAND_BUCKET).getPublicUrl(key);
  // Cache-bust so a replaced logo shows immediately.
  return `${data.publicUrl}?v=${key.length}${file.size}`;
}
