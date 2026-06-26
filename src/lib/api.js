import axios from 'axios';
import { supabase } from './supabase.js';

// Axios instance for REST / Supabase Edge Function calls.
// Defaults to the project's Edge Functions endpoint.
const baseURL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.VITE_SUPABASE_URL
    ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`
    : '/functions/v1');

export const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the current Supabase access token (or anon key) to every request
// so Edge Functions can authorize the caller.
api.interceptors.request.use(async (config) => {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token || import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
