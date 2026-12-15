import { supabase } from '../lib/supabase';

export const FIXED_PIN = '2307';
const AUTH_STORAGE_KEY = 'productivity_pin_authenticated';
const LOCKOUT_STORAGE_KEY = 'kaizen_pin_lockout_v1';
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 30_000;

interface LockoutState {
  failedAttempts: number;
  lockedUntil: number | null;
}

function readLockoutState(): LockoutState {
  try {
    const raw = localStorage.getItem(LOCKOUT_STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: null };
    const parsed = JSON.parse(raw) as Partial<LockoutState>;
    return {
      failedAttempts: typeof parsed.failedAttempts === 'number' && parsed.failedAttempts >= 0
        ? parsed.failedAttempts
        : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : null,
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: null };
  }
}

function writeLockoutState(state: LockoutState): void {
  try {
    localStorage.setItem(LOCKOUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getPinLockoutRemainingSeconds(): number {
  const state = readLockoutState();
  if (!state.lockedUntil) return 0;
  const remainingMs = state.lockedUntil - Date.now();
  if (remainingMs <= 0) {
    writeLockoutState({ failedAttempts: 0, lockedUntil: null });
    return 0;
  }
  return Math.ceil(remainingMs / 1000);
}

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
 * Verifies the user's PIN with brute-force lockout protection and, when
 * reachable, also validates via the Supabase `verify_app_pin` RPC.
 */
export async function verifyAppPin(pin: string): Promise<boolean> {
  if (getPinLockoutRemainingSeconds() > 0) {
    return false;
  }

  if (!/^\d{4}$/.test(pin)) {
    return false;
  }

  let isValid = false;

  if (pin === FIXED_PIN) {
    isValid = true;
    try {
      const { data, error } = await supabase.rpc('verify_app_pin', {
        pin_input: pin,
      });
      if (!error && typeof data === 'boolean') {
        isValid = data;
      }
    } catch {
      // Offline or RPC not yet deployed — fall back to local FIXED_PIN check
    }
  }

  if (isValid) {
    writeLockoutState({ failedAttempts: 0, lockedUntil: null });
    return true;
  }

  const current = readLockoutState();
  const nextAttempts = current.failedAttempts + 1;
  const lockedUntil =
    nextAttempts >= MAX_FAILED_ATTEMPTS ? Date.now() + LOCKOUT_DURATION_MS : null;
  writeLockoutState({ failedAttempts: nextAttempts, lockedUntil });
  return false;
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
