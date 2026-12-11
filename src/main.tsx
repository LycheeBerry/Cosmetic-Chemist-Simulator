import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { guestOpen, isPreview, sideFor } from './lib/site';
import { showViewToggle, ViewToggle } from './ViewToggle';

/**
 * Two links (what's open on the live site: src/lib/site.ts):
 *  - /        guests: the taped-off door until launch, then the game
 *  - secret   Leeann's admin address: "behind the door", the game itself
 * While building, /admin goes straight behind the door and /?closed shows the guest door.
 */
async function boot() {
  const side = await sideFor(location.pathname);
  let Root: ComponentType;
  if (side === 'guest' && !guestOpen) {
    Root = (await import('./closed/DoorPage')).DoorPage;
  } else if (side === 'admin') {
    // Behind the door: the staff access terminal first (src/admin/AdminGate.tsx).
    const [{ default: App }, { AdminGate }, { supabase }] = await Promise.all([
      import('./App'),
      import('./admin/AdminGate'),
      import('./admin/supabase'),
    ]);
    // While building without Supabase keys, previews skip the terminal; the live site never does.
    Root = !supabase && isPreview ? App : () => <AdminGate><App /></AdminGate>;
  } else {
    Root = (await import('./App')).default;
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Root />
      {showViewToggle() && <ViewToggle />}
    </StrictMode>,
  );
}

void boot();
