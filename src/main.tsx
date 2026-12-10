import { StrictMode, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { guestOpen, sideFor } from './lib/site';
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
