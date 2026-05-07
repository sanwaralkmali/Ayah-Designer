// One-direction debounced URL ⇆ Zustand sync (ARCHITECTURE.md §3.4).
//
// • Initial mount + popstate → URL parses → store.setState (flag set).
// • Store change (not from popstate) → 150ms debounce → router.replace(?serialize(state)).
// • The popstate-aware closure flag prevents back-button loops.
//
// Hook is generic over the store/state shape; concrete (serialize, parse)
// pairs live next to each store (lib/zustand/verse-url.ts in a future PR;
// inlined into the page until controls land).

'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import type { StoreApi, UseBoundStore } from 'zustand';

const DEBOUNCE_MS = 150;

export function useURLSync<S extends object>(
  store: UseBoundStore<StoreApi<S>>,
  serialize: (s: S) => URLSearchParams,
  parse:     (p: URLSearchParams) => Partial<S>,
): void {
  const router   = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let fromPopstate = false;
    let debounceHandle: ReturnType<typeof setTimeout> | null = null;

    const setFromURL = () => {
      fromPopstate = true;
      const partial = parse(new URLSearchParams(window.location.search));
      // setState's partial-merge form takes Partial<S>; safe because parse only
      // returns whitelisted fields. Cast required because Zustand's StoreApi
      // setState types are stricter than the partial we're handing it.
      store.setState(partial as Partial<S>);
      // Clear the flag on the next tick so the resulting subscribe callback
      // (already enqueued by setState) sees fromPopstate === true and skips
      // the URL write. Using microtask-after instead of synchronous so React
      // batched updates flush first.
      queueMicrotask(() => { fromPopstate = false; });
    };

    // 1. Initial hydrate from URL.
    setFromURL();

    // 2. Subscribe to store → debounced URL update.
    const unsubscribe = store.subscribe((state) => {
      if (fromPopstate) return;
      if (debounceHandle) clearTimeout(debounceHandle);
      debounceHandle = setTimeout(() => {
        const params = serialize(state);
        const qs = params.toString();
        const next = qs ? `${pathname}?${qs}` : pathname;
        router.replace(next, { scroll: false });
      }, DEBOUNCE_MS);
    });

    // 3. popstate listener — back/forward triggers re-hydrate.
    const onPopstate = () => setFromURL();
    window.addEventListener('popstate', onPopstate);

    return () => {
      unsubscribe();
      window.removeEventListener('popstate', onPopstate);
      if (debounceHandle) clearTimeout(debounceHandle);
    };
    // Hook runs once per mount; router/pathname identity are stable across
    // renders in App Router. Intentionally dependency-free.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
