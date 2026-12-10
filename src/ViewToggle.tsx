/**
 * Editing helper: switch between the guest door (/?closed) and behind the door (/admin).
 * Shown in dev and on private preview links, never on the live site.
 */
import { isPreview } from './lib/site';

export function ViewToggle() {
  const admin = /^\/admin\/*$/i.test(location.pathname);
  return (
    <nav className="view-toggle" aria-label="Switch view">
      <a href="/?closed" className={admin ? '' : 'on'}>
        Guest view
      </a>
      <a href="/admin" className={admin ? 'on' : ''}>
        Behind the door
      </a>
    </nav>
  );
}

export const showViewToggle = () => isPreview;
