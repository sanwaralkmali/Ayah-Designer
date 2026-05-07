// Verse-card designer — Client Component wrapper.
// Composes: canvas (left) + controls aside (right).
// Wires: useVerseStore + useURLSync ⇆ URL.
//
// `verseText` is server-fetched from the corpus by app/verse/page.tsx based
// on the URL searchParams. When useURLSync writes new params (debounced 150ms),
// the parent route re-renders Server-side and a fresh verseText prop arrives.

'use client';

import { useEffect, useState } from 'react';
import { useVerseStore } from '@/lib/zustand/verse-store';
import { useURLSync } from '@/lib/zustand/url-sync';
import { usePrintSizeFromRatio } from '@/lib/print/use-print-size';
import {
  isUploadId,
  getUpload,
  subscribeUploads,
} from '@/lib/uploads/custom-bg-registry';
import { serializeVerse, parseVerse } from './verse-url';
import VerseControls from './VerseControls';
import DesignerCanvas from '@/app/_components/DesignerCanvas';

type Props = {
  verseText: string;
};

export default function VerseDesigner({ verseText }: Props) {
  // Zustand subscription — reads design + citation; useURLSync round-trips
  // both to/from the URL.
  const state = useVerseStore();
  useURLSync(useVerseStore, serializeVerse, parseVerse);

  // Mirror state.ratio into --print-w / --print-h on :root so window.print()
  // produces a page sized to the chosen ratio (A4 portrait/landscape, A3, A5,
  // or any of the social-media px ratios).
  usePrintSizeFromRatio(state.ratio);

  // Resolve the current bg's blob: URL when state.bg is an upload-<uuid>.
  // We subscribe to the registry so a freshly-added upload triggers a
  // re-render that injects its URL into --custom-bg-url. Returns null for
  // catalogued backgrounds (the globals.css [data-bg] rules cover those).
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  useEffect(() => {
    function recompute(): void {
      if (isUploadId(state.bg)) {
        setCustomBgUrl(getUpload(state.bg)?.url ?? null);
      } else {
        setCustomBgUrl(null);
      }
    }
    recompute();
    return subscribeUploads(recompute);
  }, [state.bg]);

  // The dynamic per-design vars must reach <VerseContents> without inline
  // `style` props (no-inline-styles lint rule). We inject a single per-instance
  // <style> tag that scopes the vars to this designer's canvas root via the
  // `data-artifact="verse"` selector. One CSS-var injection, zero per-element
  // styles in the render tree.
  //
  // panelInsetMm × 0.5 = percent inset on each side (see globals.css comment).
  // Clamp panelOpacity / bg readability vars so a stray slider value can't
  // break rgb() / filter().
  useEffect(() => {
    const id = 'verse-canvas-vars';
    let tag = document.getElementById(id) as HTMLStyleElement | null;
    if (!tag) {
      tag = document.createElement('style');
      tag.id = id;
      document.head.appendChild(tag);
    }
    // Per-axis inset (Phase F polish — independent panel width/height).
    // Each value is mm × 0.5 → percent inset on its axis. The clamp at 48%
    // means the panel always retains at least ~4% of either canvas edge,
    // so it never fully collapses (and SVG silhouettes don't degenerate).
    // Slider max is 150 mm; the visual saturates around 96 mm (= 48%) but
    // the slider keeps moving — useful for typing exact print-mm values.
    const insetX  = Math.max(0, Math.min(48, state.panelInsetXMm * 0.5));
    const insetY  = Math.max(0, Math.min(48, state.panelInsetYMm * 0.5));
    const opacity = Math.max(0, Math.min(1,  state.panelOpacity));
    const bgDim    = Math.max(0, Math.min(80,  state.bgDim))        / 100;
    const bgBlur   = Math.max(0, Math.min(8,   state.bgBlur));
    const bgBright = Math.max(60, Math.min(140, state.bgBrightness));
    // Letter-spacing is stored as hundredths of em (URL-friendly integers).
    // Convert to em here so the CSS calc lands in the right units.
    const letterSp = Math.max(-10, Math.min(20, state.verseLetterSpacing)) / 100;
    const customBg = customBgUrl ? `--custom-bg-url: url('${customBgUrl}');` : '';
    // Accent override — when null, the data-theme rule from globals.css wins.
    // When set, override --accent at higher source-order specificity.
    const accent   = state.accentColor ? `--accent: #${state.accentColor};` : '';
    const frameStroke = Math.max(1, Math.min(6, state.frameStrokePx));
    // cornerScale stored as integer percent — convert to a unitless decimal
    // multiplier here so .verse-corner-ornament's calc() can scale the
    // responsive base size cleanly.
    const cornerMul    = Math.max(0.5, Math.min(2,  state.cornerScale / 100));
    const cornerOffset = Math.max(-20, Math.min(20, state.cornerOffsetPx));
    // Panel shadow — single intensity 0..100 maps to two CSS vars:
    //   blur:  0 px → 50 px (linear via × 0.5)
    //   alpha: 0    → 0.4   (linear via × 0.004)
    // Empirical mapping: intensity 50 ≈ pre-existing shadow-2xl/xl visual.
    const shadowI       = Math.max(0, Math.min(100, state.panelShadowIntensity));
    const shadowBlurPx  = (shadowI * 0.5).toFixed(1);
    const shadowAlpha   = (shadowI * 0.004).toFixed(3);
    tag.textContent = `[data-artifact="verse"] {
      --canvas-text:           #${state.color};
      --panel-inset-x:         ${insetX}%;
      --panel-inset-y:         ${insetY}%;
      --panel-opacity:         ${opacity};
      --frame-stroke:          ${frameStroke}px;
      --panel-shadow-blur:     ${shadowBlurPx}px;
      --panel-shadow-color:    rgba(0, 0, 0, ${shadowAlpha});
      --corner-scale:          ${cornerMul};
      --corner-offset:         ${cornerOffset}px;
      --bg-dim:                ${bgDim};
      --bg-blur:               ${bgBlur}px;
      --bg-brightness:         ${bgBright}%;
      --verse-letter-spacing:  ${letterSp}em;
      --verse-font-weight:     ${state.verseFontWeight};
      --verse-font-style:      ${state.verseFontStyle};
      --verse-text-stroke-w:   ${Math.max(0, Math.min(3, state.verseTextStrokePx))}px;
      --verse-text-stroke-c:   #${state.verseTextStrokeColor};
      ${accent}
      ${customBg}
    }`;
    return () => { /* keep the tag mounted across designer renders */ };
  }, [
    state.color, state.panelInsetXMm, state.panelInsetYMm, state.panelOpacity,
    state.frameStrokePx, state.panelShadowIntensity,
    state.cornerScale, state.cornerOffsetPx,
    state.bgDim, state.bgBlur, state.bgBrightness,
    state.verseLetterSpacing, state.verseFontWeight, state.verseFontStyle,
    state.verseTextStrokePx, state.verseTextStrokeColor,
    state.accentColor,
    customBgUrl,
  ]);

  // Effective verse text: in 'corpus' mode use the server-fetched prop;
  // in 'manual' mode use the user-typed string. Empty manual text falls
  // back to a single em-dash so the canvas isn't visually empty.
  const effectiveVerseText =
    state.verseSource === 'manual'
      ? state.manualVerseText
      : verseText;

  return (
    <main className="min-h-screen bg-gray-100 grid grid-cols-1 lg:grid-cols-[1fr_360px]">
      <div className="px-4 py-8 lg:py-12 flex items-start justify-center overflow-x-hidden">
        <DesignerCanvas artifact="verse" state={state} verseText={effectiveVerseText} />
      </div>
      <aside className="no-print bg-white border-r border-gray-200 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <VerseControls />
      </aside>
    </main>
  );
}
