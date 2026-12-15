import { supabase } from '../lib/supabase';

export const FIXED_PIN = '2307';
const AUTH_STORAGE_KEY = 'productivity_pin_authenticated';

export function getStoredAuthState(): boolean {
  try {
    return sessionStorage.getItem(AUTH_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setStoredAuthState(authenticated: boolean): void {
  try {
    if (authenticated) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
    } else {
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Verifies the user's PIN locally and, when reachable, also validates via
 * the Supabase `verify_app_pin` RPC.
 */
export async function verifyAppPin(pin: string): Promise<boolean> {
  if (pin !== FIXED_PIN) {
    return false;
  }

  try {
    const { data, error } = await supabase.rpc('verify_app_pin', {
      pin_input: pin,
    });
    if (!error && typeof data === 'boolean') {
      return data;
    }
  } catch {
    // Offline or RPC not yet deployed — fall back to local FIXED_PIN check
  }

  return pin === FIXED_PIN;
}

/**
 * Ensures an authenticated Supabase session exists (using anonymous auth when
 * available) so RLS-protected queries have a valid `auth.uid()`.
 * Returns the `user_id` or `null` if unavailable/offline.
 */
export async function ensureSupabaseSession(): Promise<string | null> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (session?.user?.id) {
      return session.user.id;
    }

    const { data, error } = await supabase.auth.signInAnonymously();
    if (!error && data.user?.id) {
      return data.user.id;
    }
  } catch {
    // Offline or anonymous auth disabled
  }

  return null;
}
