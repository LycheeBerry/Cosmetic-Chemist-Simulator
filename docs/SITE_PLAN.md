# Website plan: the door and behind the door

_Written 2026-12-10 from Leeann's notes. Same setup as Randy's Records. One step at a time; Leeann checks each step
on a computer and a phone before the next starts. Nothing opens to the public without Leeann saying so._

## Two sides
| Link | Before launch | After launch |
|---|---|---|
| Public address | The taped-off mauve lab door with the DO NOT ENTER sign (`src/closed/DoorPage.tsx`) | The game |
| Leeann's secret admin address (`STAFF_DOOR`, kept only in Vercel) | Behind the door: the game, plus editing tools as they get built | Same |
| Private Vercel preview links | Everything, with a Guest view / Behind the door switcher at the bottom | Same |

While building: `/?closed` shows the guest door, `/admin` goes behind it.

## Hosting (Vercel, chosen 2026-12-10)
1. Vercel → Add New → Project → import `Cosmetic-Chemist-Simulator`. Framework: Vite (detected).
2. Settings → Environment Variables:
   - `VITE_PREVIEW` = `true`, **Preview only**.
   - `STAFF_DOOR` = a long random address (20+ letters, numbers, dashes), **Production**. Keep it in a password manager.
   - Leave `VITE_SITE_OPEN` unset until launch day.
3. Settings → Deployment Protection: keep Vercel Authentication on for previews.

## Steps
- [x] Public door page (approved design, desktop and phone sizes).
- [ ] Hosting connected and the door checked on Leeann's phone and computer.
- [x] Admin sign-in look: keypad staff access terminal (good for now, 2026-12-11).
- [ ] Admin sign-in working: Supabase, only Leeann's account, sign-ups off, password + authenticator code,
      F2 Remember (stay signed in on this device), F1 Forgot password, Lock button to sign out. `src/admin/`.
      Vercel needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (publishable key) for Production and Preview.
      Supabase → Authentication → URL Configuration: Site URL = the live address; Redirect URLs add the live address
      and `https://*-lycheeberrys-projects.vercel.app/**`, so reset-password emails come back to the terminal.
- [ ] Phone play, cozy-game style: tap to walk, a thumb joystick, big round buttons, landscape and portrait,
      no keyboard shortcuts needed (today the game uses WASD, B, Tab/J and Esc).
- [ ] Admin editing: ingredients, hints and text from forms, with a preview of what visitors see.
- [ ] Launch: Leeann says "open it", then `VITE_SITE_OPEN=true` on Production.
