import { useEffect, useState } from 'react';

const cache = new Map<string, Promise<string | null>>();

/** HEAD-probes candidate URLs and resolves to the first real (non-HTML) asset, or null. */
function resolveFirst(candidates: readonly string[]): Promise<string | null> {
  const key = candidates.join('|');
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      for (const url of candidates) {
        try {
          const res = await fetch(url, { method: 'HEAD' });
          const type = res.headers.get('content-type') ?? '';
          // Dev servers answer unknown paths with index.html, so reject HTML responses.
          if (res.ok && !type.includes('text/html')) return url;
        } catch {
          /* try next */
        }
      }
      return null;
    })();
    cache.set(key, p);
  }
  return p;
}

/** `undefined` while probing, `null` if nothing exists, otherwise the URL. */
export function useResolvedAsset(candidates: readonly string[]): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  const key = candidates.join('|');
  useEffect(() => {
    let alive = true;
    resolveFirst(candidates).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return url;
}
