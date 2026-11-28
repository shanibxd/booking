import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY;

if (!url || !serviceKey) {
  throw new Error('Missing Supabase server environment variables');
}

export const supabase = createClient(url, serviceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// This client is used only for password verification through Supabase Auth.
// Never use the service-role client in browser code or expose it to users.
export const supabaseAuth = anonKey ? createClient(url, anonKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
}) : null;

export const supabaseConfigured = Boolean(url && serviceKey && anonKey);
