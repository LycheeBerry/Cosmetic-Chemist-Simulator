import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { pbkdf2Sync } from 'node:crypto';

/** Leeann's secret admin address → one-way hash for the build (checked in src/lib/site.ts). */
function staffDoor(mode: string) {
  const door = (loadEnv(mode, process.cwd(), 'STAFF_').STAFF_DOOR ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase();
  const salt = 'cosmetic-chemist-simulator/staff-door';
  const iterations = 200_000;
  if (!door) return { hash: '', salt, iterations };
  if (!/^[a-z0-9-]{20,}$/.test(door))
    throw new Error('STAFF_DOOR must be at least 20 characters: letters, numbers and dashes only.');
  return { hash: pbkdf2Sync(door, salt, iterations, 32, 'sha256').toString('hex'), salt, iterations };
}

export default defineConfig(({ mode }) => ({
  define: { __STAFF_DOOR__: JSON.stringify(staffDoor(mode)) },
  plugins: [react(), tailwindcss()],
  build: {
    chunkSizeWarningLimit: 2000,
  },
}));
