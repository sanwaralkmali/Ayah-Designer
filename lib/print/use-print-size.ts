// usePrintSize — writes the --print-w / --print-h CSS variables on :root,
// which the @page rule in app/print.css reads when window.print() runs.
// Also restores the previous values on unmount so route navigation doesn't
// leave stale variables behind.
//
// See ARCHITECTURE.md §2.3 — the var-driven @page rule is the SINGLE source
// of truth for print page size. The legacy bug (verse.html:315 vs 1068-1073)
// was the static @page rule racing the dynamic injected one; this hook is
// how we keep that single-source-of-truth contract.

'use client';

import { useEffect } from 'react';
import { RATIOS, type RatioId } from '@/data/backgrounds';

/**
 * Low-level: takes ready-to-use CSS dimension strings (e.g. '297mm', '1080px').
 * Use the higher-level usePrintSizeFromRatio for the verse case where the ratio
 * comes from state.
 */
export function usePrintSize(width: string, height: string): void {
  useEffect(() => {
    const root = document.documentElement;
    const prevW = root.style.getPropertyValue('--print-w');
    const prevH = root.style.getPropertyValue('--print-h');
    root.style.setProperty('--print-w', width);
    root.style.setProperty('--print-h', height);
    return () => {
      // Restore prior values on unmount or width/height change. Empty
      // previous values mean "remove the inline override and fall back to
      // :root's declarative default" (per globals.css).
      if (prevW) root.style.setProperty('--print-w', prevW);
      else       root.style.removeProperty('--print-w');
      if (prevH) root.style.setProperty('--print-h', prevH);
      else       root.style.removeProperty('--print-h');
    };
  }, [width, height]);
}

/**
 * Higher-level: looks up the ratio's mm-or-px dimensions from data/backgrounds.ts
 * and forwards them to usePrintSize. The verse designer subscribes to
 * state.ratio and feeds it here.
 */
export function usePrintSizeFromRatio(ratio: RatioId): void {
  const r = RATIOS.find((x) => x.id === ratio);
  let width  = '210mm';
  let height = '297mm';
  if (r) {
    if (r.kind === 'print' && r.wMm !== undefined && r.hMm !== undefined) {
      width  = `${r.wMm}mm`;
      height = `${r.hMm}mm`;
    } else if (r.kind === 'social' && r.wPx !== undefined && r.hPx !== undefined) {
      width  = `${r.wPx}px`;
      height = `${r.hPx}px`;
    }
  }
  usePrintSize(width, height);
}
