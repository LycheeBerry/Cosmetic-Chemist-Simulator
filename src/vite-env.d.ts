/// <reference types="vite/client" />
interface ImportMetaEnv {
  readonly VITE_PREVIEW?: string;
  readonly VITE_SITE_OPEN?: string;
}
/** Filled in by vite.config.ts from STAFF_DOOR; an empty hash means there is no admin door on the live site. */
declare const __STAFF_DOOR__: { hash: string; salt: string; iterations: number };
