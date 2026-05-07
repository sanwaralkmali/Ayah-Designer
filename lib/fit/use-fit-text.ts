// useFitText — binary-search the largest font-size that lets `textRef`'s
// content fit entirely within `containerRef`. Mirrors the legacy
// verse.html:1222-1257 fitVerseToFrame() function, but as a typed React hook.
//
// Why useLayoutEffect (not useEffect): we mutate font-size and immediately
// read scrollWidth/scrollHeight in the same loop. Layout effects fire
// synchronously after render but before paint, so the user never sees the
// pre-fit (overflowing) state.
//
// Why direct DOM mutation (not setState): the binary search runs 14
// iterations per call and would re-render React 14 times if it went through
// useState. Imperative font-size mutation keeps it to one synchronous loop.
//
// Why ResizeObserver: the deps array catches verse-text + font + toggle
// changes, but it can't see CSS-driven size changes (ratio change reshapes
// the canvas → container resizes without React knowing). ResizeObserver
// catches those transparently.

'use client';

import { useLayoutEffect, type RefObject } from 'react';

const DEFAULT_ITERATIONS = 14;
const DEFAULT_MIN_PX     = 14;
const DEFAULT_MAX_PX     = 64;

export type UseFitTextOptions = {
  /** Smallest font-size in pixels the search will accept. Default 14. */
  minPx?: number;
  /** Largest font-size in pixels the search will accept. Default 64. */
  maxPx?: number;
  /** Binary-search iteration count. 14 ≈ 0.003px precision in [14, 64]. */
  iterations?: number;
  /**
   * When false, the hook is a no-op: no binary search, no ResizeObserver, no
   * font-size mutation. Used when a caller is overriding font-size manually
   * (e.g. state.manualFontSize) and doesn't want auto-fit fighting it.
   */
  enabled?: boolean;
};

export function useFitText(
  textRef:      RefObject<HTMLElement | null>,
  containerRef: RefObject<HTMLElement | null>,
  deps:         ReadonlyArray<unknown>,
  opts:         UseFitTextOptions = {},
): void {
  const {
    minPx      = DEFAULT_MIN_PX,
    maxPx      = DEFAULT_MAX_PX,
    iterations = DEFAULT_ITERATIONS,
    enabled    = true,
  } = opts;

  useLayoutEffect(() => {
    if (!enabled) return;
    const text      = textRef.current;
    const container = containerRef.current;
    if (!text || !container) return;

    function fit() {
      if (!text || !container) return;
      const availH = container.clientHeight;
      const availW = container.clientWidth;
      if (availH <= 0 || availW <= 0) return;

      let lo = minPx;
      let hi = maxPx;
      for (let i = 0; i < iterations; i++) {
        const mid = (lo + hi) / 2;
        text.style.fontSize = `${mid}px`;
        const fits = text.scrollHeight <= availH && text.scrollWidth <= availW;
        if (fits) lo = mid;
        else      hi = mid;
      }
      // Math.floor rounds down to the largest integer pixel that definitely
      // fits — sub-pixel values render slightly differently across browsers.
      text.style.fontSize = `${Math.floor(lo)}px`;
    }

    fit();

    // Re-fit on container resize. This catches:
    //   • ratio change that reshapes the canvas (different panel height)
    //   • viewport resize (canvas scales between max-w-[900px] and full width)
    //   • parent flexbox reflow when basmala / surahInfo toggle visibility
    //     (the deps array also catches these, but ResizeObserver is the
    //     single-source-of-truth for layout-driven changes).
    const ro = new ResizeObserver(fit);
    ro.observe(container);
    return () => ro.disconnect();

    // textRef and containerRef are stable refs — not in deps.
    // minPx/maxPx/iterations are typically constants per call site.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
