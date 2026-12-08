import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import { PORTRAITS } from '../config/assets';

/** Chemist portrait that walks through candidate files and falls back to an icon. */
export function Portrait({ ppe, className = '' }: { ppe: boolean; className?: string }) {
  const candidates = ppe ? PORTRAITS.ppe : PORTRAITS.casual;
  const [idx, setIdx] = useState(0);
  useEffect(() => setIdx(0), [ppe]);
  const src = candidates[idx];
  return (
    <div className={`overflow-hidden bg-rose-soft ${className}`}>
      {src ? (
        <img
          key={src}
          src={src}
          alt={ppe ? 'Chemist in lab coat, goggles and nitrile gloves' : 'Chemist in casual clothes'}
          className="h-full w-full object-cover object-top"
          onError={() => setIdx((i) => i + 1)}
          draggable={false}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center text-rose">
          <UserRound className="h-1/2 w-1/2" />
        </div>
      )}
    </div>
  );
}
