import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) throw new Error('Copy .env.example to .env.local and set the Supabase values.');

export const supabase = createClient<Database>(url, key, { auth: { flowType: 'pkce' } });
export const appName: string = import.meta.env.VITE_APP_NAME || 'CRM';

/** Unwraps a Supabase response, throwing its error. */
export function must<R extends { data: unknown; error: { message: string } | null }>(result: R): NonNullable<R['data']> {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<R['data']>;
}
