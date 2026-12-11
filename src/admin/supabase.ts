/**
 * Leeann's sign-in service. Only her account exists, and sign-ups are turned off in Supabase.
 * The URL and the publishable key are meant to be public; the secret key never goes in this repo.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** "Remember me" (F2 on the terminal): on = stay signed in on this device, off = signed out when the browser closes. */
const REMEMBER_KEY = 'ccs_admin_remember';
export function getRemember() {
  try {
    return localStorage.getItem(REMEMBER_KEY) !== 'off';
  } catch {
    return true;
  }
}
export function setRemember(on: boolean) {
  try {
    localStorage.setItem(REMEMBER_KEY, on ? 'on' : 'off');
  } catch {
    /* private mode: nothing to remember */
  }
}

/** Saves the session in localStorage when remembering, otherwise only for this browser session. */
const storage = {
  getItem: (k: string) => {
    try {
      return localStorage.getItem(k) ?? sessionStorage.getItem(k);
    } catch {
      return null;
    }
  },
  setItem: (k: string, v: string) => {
    try {
      const keep = getRemember();
      (keep ? localStorage : sessionStorage).setItem(k, v);
      (keep ? sessionStorage : localStorage).removeItem(k);
    } catch {
      /* ignore */
    }
  },
  removeItem: (k: string) => {
    try {
      localStorage.removeItem(k);
      sessionStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  },
};

export const supabase: SupabaseClient | null =
  url && key ? createClient(url, key, { auth: { storage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
