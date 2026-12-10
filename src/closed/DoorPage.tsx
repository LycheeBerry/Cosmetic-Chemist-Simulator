/**
 * What guests see before launch: a mauve lab door, taped off, with a DO NOT ENTER sign.
 * Shown on the public link until VITE_SITE_OPEN is set (see src/lib/site.ts). While building, open /?closed.
 * The markup is fixed text written here, so it is set as HTML; nothing from visitors goes into it.
 */
import { useEffect, useRef } from 'react';
import './door.css';

const SCENE = `<section class="scene" aria-label="Coming soon: a taped-off lab door with a DO NOT ENTER sign">
  <div class="floor" aria-hidden="true"></div>
  <div class="refl" aria-hidden="true"></div>
  <div class="door">
    <div class="leaves" aria-hidden="true">
      <div class="leaf"><span class="hinge h1"></span><span class="hinge h2"></span><div class="win"></div><div class="lever"><i></i></div><div class="lock"></div><div class="kick"></div></div>
      <div class="leaf"><span class="hinge h1"></span><span class="hinge h2"></span><div class="win"></div><div class="kick"></div></div>
    </div>
    <div class="tape solid t1" aria-hidden="true"><div class="strip"></div></div>
    <div class="tape striped t2" aria-hidden="true"><div class="strip"></div></div>
    <div class="tape striped t3" aria-hidden="true"><div class="strip"></div></div>
    <div class="tape solid t4" aria-hidden="true"><div class="strip"></div></div>

    <div class="sign" role="img" aria-label="Sign: Do not enter. Cosmetic Chemist Simulator, coming soon.">
      <span class="screw s1"></span><span class="screw s2"></span><span class="screw s3"></span><span class="screw s4"></span>
      <p class="band">Do not enter</p>
      <div class="body">
        <svg class="icon" viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="girl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8cbc"/><stop offset="1" stop-color="#e0407f"/></linearGradient>
            <linearGradient id="ring" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8262e"/><stop offset="1" stop-color="#b8131a"/></linearGradient>
          </defs>
          <circle cx="60" cy="60" r="53" fill="#fff"/>
          <g fill="url(#girl)">
            <circle cx="60" cy="29" r="9.5"/>
            <path d="M66 22 Q78 20 76 34 Q74 44 70 46 Q73 36 68 30 Z"/>
            <circle cx="69" cy="21" r="3.6"/>
            <path d="M56.5 37.5 h7 v4 h-7 z"/>
            <path d="M50 42 Q60 38.5 70 42 L72 60 L81 84 Q60 89 39 84 L48 60 Z"/>
            <path d="M49 43 L40 63 Q39 66 41.5 66.5 L44 66 L51 49 Z"/>
            <path d="M71 43 L80 63 Q81 66 78.5 66.5 L76 66 L69 49 Z"/>
            <rect x="51" y="85" width="6" height="19" rx="2.5"/>
            <rect x="63" y="85" width="6" height="19" rx="2.5"/>
          </g>
          <circle cx="60" cy="60" r="49" fill="none" stroke="url(#ring)" stroke-width="11"/>
          <line x1="25.5" y1="25.5" x2="94.5" y2="94.5" stroke="url(#ring)" stroke-width="11"/>
        </svg>
        <p class="name"><span>Cosmetic Chemist</span><span>Simulator</span></p>
        <div class="rule"></div>
        <p class="soon">Coming soon</p>
      </div>
    </div>
  </div>
</section>`;

const WORDS = ['Do not enter', 'Coming soon'];

/** Small seeded random, so every tape gets its own torn ends and they look the same on every visit. */
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Points down one torn end of a tape; x is a % of the tape's length. */
function tornEnd(R: () => number, right: boolean): [number, number][] {
  const n = 4 + Math.floor(R() * 6);
  const amp = 0.6 + R() * 1.9;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    let y = (i / n) * 100;
    let x = R() * amp;
    if (i > 0 && i < n && R() < 0.3) x += amp * 0.8; // an occasional deeper notch
    if (i > 0 && i < n) y += (R() - 0.5) * (60 / n); // uneven spacing
    pts.push([right ? r2(100 - x) : r2(x), r2(Math.min(100, Math.max(0, y)))]);
  }
  return pts;
}

export function DoorPage() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.querySelectorAll<HTMLElement>('.tape').forEach((t, i) => {
      const R = rng(9301 + i * 7919);
      const left = tornEnd(R, false);
      const right = tornEnd(R, true);
      const poly = [...right, ...left.reverse()].map(([x, y]) => `${x}% ${y}%`);
      const strip = t.querySelector<HTMLElement>('.strip');
      if (!strip) return;
      strip.style.clipPath = `polygon(${poly.join(',')})`;
      t.style.left = `${(-16 + R() * 7).toFixed(1)}%`;
      t.style.width = `${(124 + R() * 10).toFixed(1)}%`;
      if (t.classList.contains('solid')) {
        strip.replaceChildren(
          ...Array.from({ length: 8 }, (_, k) => {
            const b = document.createElement('b');
            b.textContent = WORDS[(k + i) % 2];
            return b;
          }),
        );
      }
    });
  }, []);
  return <main ref={root} className="ccs-door" dangerouslySetInnerHTML={{ __html: SCENE }} />;
}
