import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.warn('[Supabase] Missing env vars — auth will be unavailable. Using guest mode.');
}

export function createClient() {
  return createBrowserClient(
    supabaseUrl || 'https://cvkjvxisvubwfirmgovc.supabase.co',
    supabaseKey || ''
  );
}

export const supabase = createClient();
