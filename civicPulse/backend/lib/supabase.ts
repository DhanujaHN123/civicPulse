import 'dotenv/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | undefined;

export function getSupabaseClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key || /your-project|your-server-only/i.test(`${url} ${key}`)) {
    throw new Error('Supabase mode needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the project-root .env file.');
  }
  if (!client) {
    client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}
