/**
 * Which doors are open on the live site. Same idea as Randy's Records: everything is closed unless a Vercel
 * environment variable opens it, so nothing goes public by accident.
 *
 *  VITE_PREVIEW=true    Vercel's *Preview* environment only (those links sit behind Leeann's Vercel login).
 *                       Behaves like dev: the game is open and the view switcher shows.
 *  VITE_SITE_OPEN=true  *Production* on launch day, after Leeann says so. Opens the game to guests.
 *  STAFF_DOOR           Leeann's secret admin address (typed into Vercel only, never written in this repo).
 *                       It opens "behind the door" (the game) on the live site before launch.
 *
 * These only hide screens. Anything private must be protected by a real log-in, never by this file.
 */
export const isPreview = import.meta.env.DEV || import.meta.env.VITE_PREVIEW === 'true';

/** 'guest' = the public link · 'admin' = behind the door (the game, plus editing tools as they get built). */
export type Side = 'guest' | 'admin';

/** Shortcut to the admin side while building. Doesn't exist on the live site. */
const isAdminPath = (pathname: string) => isPreview && /^\/admin\/*$/i.test(pathname);

/** While building, /?closed shows what guests see before launch. */
export const guestOpen = isPreview
  ? !new URLSearchParams(location.search).has('closed')
  : import.meta.env.VITE_SITE_OPEN === 'true';

/**
 * vite.config.ts puts only a slow, one-way hash of STAFF_DOOR in the build,
 * so reading the site's code doesn't reveal the address.
 */
async function isStaffDoor(pathname: string) {
  const { hash, salt, iterations } = __STAFF_DOOR__;
  if (!hash) return false;
  try {
    const typed = decodeURIComponent(pathname).replace(/^\/+|\/+$/g, '').toLowerCase();
    if (!typed) return false;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(typed), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations },
      key,
      256,
    );
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('') === hash;
  } catch {
    return false;
  }
}

/** Every address that isn't the admin door looks exactly like the guest site. */
export async function sideFor(pathname: string): Promise<Side> {
  if (isAdminPath(pathname)) return 'admin';
  return (await isStaffDoor(pathname)) ? 'admin' : 'guest';
}
