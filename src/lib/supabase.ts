import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

/**
 * Validate that client environment variables are provided and safe.
 * Never use service_role keys on the client-side.
 */
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.trim() !== '' &&
  supabaseAnonKey.trim() !== '' &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseUrl.includes('placeholder')
);

// Safety guard: ensure no service-role key is mistakenly used in frontend environment variables
if (supabaseAnonKey && (supabaseAnonKey.includes('service_role') || supabaseAnonKey.startsWith('sb_secret_'))) {
  console.error(
    '[SECURITY WARNING] Supabase Service Role Key detected in client-side environment. Only use the public anon key in VITE_SUPABASE_ANON_KEY.'
  );
}

let safeUrl = isSupabaseConfigured ? supabaseUrl : 'https://placeholder-project.supabase.co';
if (safeUrl.includes('supabase.com/dashboard/project/')) {
  const match = safeUrl.match(/project\/([a-zA-Z0-9]+)/);
  if (match && match[1]) {
    safeUrl = `https://${match[1]}.supabase.co`;
  }
}
const safeKey = isSupabaseConfigured ? supabaseAnonKey : 'placeholder-anon-key';

export const supabase = createClient<Database>(safeUrl, safeKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
