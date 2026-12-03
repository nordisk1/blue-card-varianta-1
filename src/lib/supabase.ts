import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const rawAnonKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    rawUrl !== 'https://your-project-id.supabase.co' &&
    !rawUrl.includes('your-project-id') &&
    !rawUrl.includes('placeholder') &&
    rawUrl.startsWith('http')
);

// Use a non-working placeholder only for local development so the app does not crash
// when the env file is missing. The UI guards against using it.
const fallbackUrl = 'https://placeholder-project.supabase.co';
const fallbackAnonKey = 'placeholder-anon-key';

export const supabaseUrl = isSupabaseConfigured ? rawUrl : fallbackUrl;
export const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : fallbackAnonKey;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: isSupabaseConfigured,
    autoRefreshToken: isSupabaseConfigured,
  },
});

export interface SupabaseHealthResult {
  isConfigured: boolean;
  urlProvided: boolean;
  keyProvided: boolean;
  url: string;
  connected: boolean;
  authWorking: boolean;
  dbWorking: boolean;
  latencyMs?: number;
  errorMessage?: string;
  details?: string;
}

export async function checkSupabaseHealth(): Promise<SupabaseHealthResult> {
  const result: SupabaseHealthResult = {
    isConfigured: isSupabaseConfigured,
    urlProvided: Boolean(rawUrl && rawUrl.trim() !== ''),
    keyProvided: Boolean(rawAnonKey && rawAnonKey.trim() !== ''),
    url: rawUrl ? `${rawUrl.slice(0, 18)}...` : '(nesetat)',
    connected: false,
    authWorking: false,
    dbWorking: false,
  };

  if (!isSupabaseConfigured) {
    result.errorMessage =
      'Lipsesc variabilele de mediu VITE_SUPABASE_URL și VITE_SUPABASE_PUBLISHABLE_KEY din fișierul .env';
    return result;
  }

  const startTime = Date.now();
  try {
    const { error: authError } = await supabase.auth.getSession();
    result.latencyMs = Date.now() - startTime;
    if (authError) {
      result.errorMessage = `Eroare Auth Supabase: ${authError.message}`;
    } else {
      result.authWorking = true;
    }

    const { error: dbError } = await supabase
      .from('blue_card_requests')
      .select('id')
      .limit(1);

    if (dbError) {
      // If code is PGRST116 or permissions, server is still reachable
      result.details = `Răspuns BD: ${dbError.message} (${dbError.code || 'fără cod'})`;
      // If error code is connection failure:
      if (dbError.message.includes('fetch') || dbError.message.includes('network')) {
        result.dbWorking = false;
      } else {
        result.dbWorking = true;
      }
    } else {
      result.dbWorking = true;
    }

    result.connected = result.authWorking || result.dbWorking;
  } catch (err: unknown) {
    result.latencyMs = Date.now() - startTime;
    result.errorMessage = err instanceof Error ? err.message : 'Nu s-a putut stabili conexiunea de rețea cu Supabase';
  }

  return result;
}
