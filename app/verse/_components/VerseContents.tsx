// Verse-card render — the inside of <DesignerCanvas> for `artifact: 'verse'`.
//
// Phase D rebased: the panel silhouette is no longer a single rectangle. The
// 11-shape catalog in panels.tsx (Cartouche / Tablet / Mihrab / Octagonal /
// Scalloped / Quatrefoil / Trefoil / Wave / Starburst / DoubleArched / None)
// each owns its own SVG path + content padding. PANEL_COMPONENTS dispatches.
//
// External-to-panel decorations live here:
//   • CornerOrnaments — overlay applied for every shape except 'none'. State
//     drives the ornament style (state.corner) — 'classic' renders an inline
//     SVG flourish, 'none' renders nothing, others mirror a PNG at 4 corners.
//   • Divider — gold gradient + diamond between basmala / verse / surah-info,
//     conditional on state.dividers.
//
// Background readability layers (bg image, blur+brightness filter, dim
// overlay) are unchanged from Phase B — they sit beneath the panel.
//
// Manual font-size / line-height: imperative DOM mutation via verseTextRef
// when state.manualFontSize is set; useFitText is disabled in that case.

'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';
import type { VerseState } from '@/lib/zustand/verse-store';
import { SURAHS, CORNER_ORNAMENTS } from '@/data';
import { enDigitsToAr } from '@/lib/arabic-digits';
import { useFitText } from '@/lib/fit/use-fit-text';
import { PANEL_COMPONENTS, ROUND_SHAPES, RubElHizb } from './panels';

type Props = {
  state:     VerseState;
  verseText: string;
};

const FONT_CLASS_BY_ID: Record<VerseState['font'], string> = {
  amiri:           'font-amiri',
  scheherazade:    'font-scheherazade',
  'noto-naskh':    'font-noto-naskh',
  lateef:          'font-lateef',
  cairo:           'font-cairo',
  'aref-ruqaa':    'font-aref',
  'reem-kufi':     'font-reem-kufi',
  tajawal:         'font-tajawal',
  markazi:         'font-markazi',
  'el-messiri':    'font-el-messiri',
  mirza:           'font-mirza',
  katibeh:         'font-katibeh',
  'noto-kufi':     'font-noto-kufi',
  'noto-nastaliq': 'font-noto-nastaliq',
  rakkas:          'font-rakkas',
  vazirmatn:       'font-vazirmatn',
  harmattan:       'font-harmattan',
  lalezar:         'font-lalezar',
  gulzar:          'font-gulzar',
  // User-curated additions
  'aref-ruqaa-ink': 'font-aref-ink',
  'ibm-plex':       'font-ibm-plex',
  'reem-kufi-ink':  'font-reem-kufi-ink',
};

// ─── Corner-ornament overlay ──────────────────────────────────────────────
// Mirrors the chosen ornament (PNG or inline flourish) at all four corners
// of the panel's bounding rectangle. Sits OUTSIDE the panel silhouette so
// it works for any shape.

function CornerOrnaments({ corner }: { corner: VerseState['corner'] }) {
  if (corner === 'none') return null;

  if (corner === 'classic') {
    return (
      <>
        <ClassicCorner className="top-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]" />
        <ClassicCorner className="top-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)] -scale-x-100" />
        <ClassicCorner className="bottom-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)] -scale-y-100" />
        <ClassicCorner className="bottom-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)] -scale-x-100 -scale-y-100" />
      </>
    );
  }

  // Polish 10 — rub-el-hizb at corners renders the inline SVG version (same
  // component as the cartouche tiraz) so accent override propagates here too.
  // The 8-point star is symmetric, so no scale-x/scale-y mirrors are needed.
  if (corner === 'rub-el-hizb') {
    const cls = 'absolute verse-corner-ornament z-30';
    return (
      <>
        <RubElHizb className={cn(cls, 'top-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]')} />
        <RubElHizb className={cn(cls, 'top-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)]')} />
        <RubElHizb className={cn(cls, 'bottom-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]')} />
        <RubElHizb className={cn(cls, 'bottom-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)]')} />
      </>
    );
  }

  // Polish 11 — 'islamic-star' as 8-point gold star + cream center.
  if (corner === 'islamic-star') {
    return (
      <>
        <IslamicStarCorner className="top-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]" />
        <IslamicStarCorner className="top-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)]" />
        <IslamicStarCorner className="bottom-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]" />
        <IslamicStarCorner className="bottom-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)]" />
      </>
    );
  }

  // Polish 12 — 'bismillah' as Unicode glyph styled with --accent.
  if (corner === 'bismillah') {
    return (
      <>
        <BismillahCorner className="top-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]" />
        <BismillahCorner className="top-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)]" />
        <BismillahCorner className="bottom-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)]" />
        <BismillahCorner className="bottom-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)]" />
      </>
    );
  }

  const meta = CORNER_ORNAMENTS.find((c) => c.id === corner);
  if (!meta?.src) return null;
  const src = `/${meta.src}`;

  return (
    <>
      <img src={src} alt="" loading="eager" aria-hidden="true"
        className="absolute top-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)] verse-corner-ornament z-30 drop-shadow-lg" />
      <img src={src} alt="" loading="eager" aria-hidden="true"
        className="absolute top-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)] verse-corner-ornament z-30 drop-shadow-lg -scale-x-100" />
      <img src={src} alt="" loading="eager" aria-hidden="true"
        className="absolute bottom-[var(--corner-offset,-8px)] left-[var(--corner-offset,-8px)] verse-corner-ornament z-30 drop-shadow-lg -scale-y-100" />
      <img src={src} alt="" loading="eager" aria-hidden="true"
        className="absolute bottom-[var(--corner-offset,-8px)] right-[var(--corner-offset,-8px)] verse-corner-ornament z-30 drop-shadow-lg -scale-x-100 -scale-y-100" />
    </>
  );
}

// 'classic' has src=null in CORNER_ORNAMENTS — render an inline gold flourish
// (gem + halo) so the visual still differs from 'none'. fill / stroke route
// through var(--accent) so the corner flourishes track Phase-C accent override.
function ClassicCorner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn('absolute verse-corner-ornament z-30 drop-shadow', className)}
    >
      <g>
        <path d="M16 4 L26 16 L16 28 L6 16 Z" fill="var(--accent)" stroke="var(--accent)" strokeWidth="0.6" />
        <circle cx="16" cy="16" r="3.2" fill="#fefcf6" stroke="var(--accent)" strokeWidth="0.8" />
      </g>
    </svg>
  );
}

// 'islamic-pattern' — 8-point star inscribed in a 100×100 viewBox (computed
// once at module load) with a small cream-fill centre. Symmetric, so we
// don't mirror across the four corners. Tracks the Phase-C accent override.
const ISLAMIC_STAR_PATH = (() => {
  const points = 8, cx = 50, cy = 50, outer = 45, inner = 18;
  const verts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI / points) - Math.PI / 2;
    const r = (i % 2 === 0) ? outer : inner;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    verts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return verts.join(' ') + ' Z';
})();

function IslamicStarCorner({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cn('absolute verse-corner-ornament z-30 drop-shadow', className)}
    >
      <path d={ISLAMIC_STAR_PATH} fill="var(--accent)" />
      <circle cx="50" cy="50" r="9" fill="#fefcf6" stroke="var(--accent)" strokeWidth={1.5} />
    </svg>
  );
}

// 'bismillah' — Unicode ligature U+FDFD ﷽ rendered as text in --accent.
// Amiri / Scheherazade / Noto Naskh all support the single-character
// basmala glyph; for ornament use we pin the family to Amiri so size and
// shape are predictable across designs. RTL orientation is preserved at
// every corner — mirroring would reverse the calligraphy, which is wrong
// for a basmala glyph.
function BismillahCorner({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute verse-corner-ornament z-30',
        'flex items-center justify-center',
        'font-amiri text-3xl leading-none text-[color:var(--accent)] drop-shadow',
        className,
      )}
    >
      ﷽
    </span>
  );
}

// ─── Decorative pattern overlay ───────────────────────────────────────────
// SVG <pattern> tile that renders between the bg image and the panel. Stroke
// + fill route through var(--accent) so the pattern follows the user's
// frame-color override. Opacity is a unitless attribute on the outer <svg>
// (avoids the no-inline-styles lint).
//
// Pattern definitions are inlined as JSX so each renders with the current
// accent var. Switching state.bgPattern swaps the <pattern> element. Returns
// null when no pattern is selected or opacity is zero — keeps the DOM clean
// for the common "no pattern" case.

function PatternOverlay({
  pattern,
  opacityPct,
}: {
  pattern:    VerseState['bgPattern'];
  opacityPct: number;
}) {
  if (pattern === 'none' || opacityPct === 0) return null;
  const op = Math.max(0, Math.min(0.6, opacityPct / 100));
  // Each <pattern> element carries a literal string id so the static analyzer
  // can see them as four distinct values. At runtime only one of the four
  // && branches actually renders, so DOM never has duplicate ids.
  return (
    <svg
      aria-hidden="true"
      className="absolute inset-0 w-full h-full pointer-events-none"
      opacity={op}
    >
      <defs>
        {pattern === 'diamonds' && (
          <pattern id="verse-pattern-diamonds" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M20 0 L40 20 L20 40 L0 20 Z" fill="none" stroke="var(--accent)" strokeWidth="0.5" />
            <circle cx="20" cy="20" r="3" fill="none" stroke="var(--accent)" strokeWidth="0.3" />
          </pattern>
        )}
        {pattern === 'dots' && (
          <pattern id="verse-pattern-dots" x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="8" r="1.2" fill="var(--accent)" />
          </pattern>
        )}
        {pattern === 'weave' && (
          <pattern id="verse-pattern-weave" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M0 0 L20 20 M0 20 L20 0" stroke="var(--accent)" strokeWidth="0.5" />
          </pattern>
        )}
        {pattern === 'arabesque' && (
          <pattern id="verse-pattern-arabesque" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
            <circle cx="30" cy="30" r="22" fill="none" stroke="var(--accent)" strokeWidth="0.4" />
            <path
              d="M30 8 L30 52 M8 30 L52 30 M14 14 L46 46 M46 14 L14 46"
              stroke="var(--accent)"
              strokeWidth="0.3"
            />
            <circle cx="30" cy="30" r="6" fill="none" stroke="var(--accent)" strokeWidth="0.3" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#verse-pattern-${pattern})`} />
    </svg>
  );
}

// ─── Print-preview overlay ────────────────────────────────────────────────
// Non-capturing, non-printing trim + safe-area guides. Shown when
// state.showPrintGuides is on. The dashed cyan border traces the canvas
// trim line; the dashed amber inset rectangle marks a 4% safe area
// (≈10mm on A4 portrait). data-no-capture excludes from html-to-image output;
// no-print hides during window.print().

function PrintGuides() {
  return (
    <div
      data-no-capture="true"
      aria-hidden="true"
      className="no-print absolute inset-0 pointer-events-none z-40"
    >
      <div className="absolute inset-0 border-2 border-dashed border-cyan-500/70 rounded-md" />
      <div className="absolute inset-[4%] border border-dashed border-amber-500/70" />
      <span className="absolute top-1 left-1 text-[10px] font-mono bg-cyan-500/85 text-white px-1.5 py-0.5 rounded shadow">
        حدّ القص
      </span>
      <span className="absolute top-[4%] right-[4%] -mt-0.5 -mr-0.5 text-[10px] font-mono bg-amber-500/85 text-white px-1.5 py-0.5 rounded shadow">
        منطقة آمنة
      </span>
    </div>
  );
}

// ─── Decorative divider ───────────────────────────────────────────────────
// Thin gold gradient with a center diamond. Marks transitions between
// basmala / verse / surah-info when state.dividers is on.

function Divider() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-2 my-2 flex-shrink-0">
      <div className="h-px w-12 sm:w-16 bg-gradient-to-r from-transparent via-[color:var(--accent)] to-[color:var(--accent)]" />
      <span className="block w-1.5 h-1.5 rotate-45 bg-[color:var(--accent)]" />
      <div className="h-px w-12 sm:w-16 bg-gradient-to-l from-transparent via-[color:var(--accent)] to-[color:var(--accent)]" />
    </div>
  );
}

export default function VerseContents({ state, verseText }: Props) {
  const fontClass = FONT_CLASS_BY_ID[state.font];
  const surahMeta = SURAHS.find((s) => s.number === state.surah);

  const verseLabel = state.ayahFrom === state.ayahTo
    ? `الآية ${enDigitsToAr(state.ayahFrom)}`
    : `الآيات ${enDigitsToAr(state.ayahFrom)} - ${enDigitsToAr(state.ayahTo)}`;

  const isDark      = state.darkMode;
  const isFrameless = state.frame === 'none';
  // Round/irregular silhouettes (quatrefoil / scalloped / starburst) don't
  // have rectangular trim corners — corner ornaments would float in dead
  // air against the bg outside the panel silhouette. Suppress them here;
  // VerseControls also disables the picker for these shapes.
  const showCorners = !isFrameless && !ROUND_SHAPES.includes(state.frame);

  const fitContainerRef = useRef<HTMLDivElement>(null);
  const verseTextRef    = useRef<HTMLParagraphElement>(null);

  const useManualSize =
    typeof state.manualFontSize === 'number' && state.manualFontSize > 0;

  // Auto-fit binary-search runs only when manual size is OFF. ResizeObserver
  // inside the hook catches ratio + viewport changes; the deps array catches
  // every state field that affects available height.
  useFitText(
    verseTextRef,
    fitContainerRef,
    [
      verseText, state.font, state.basmala, state.surahInfo, state.surah,
      state.dividers, state.frame, useManualSize,
    ],
    { enabled: !useManualSize },
  );

  // Manual overrides — applied imperatively so we don't add a JSX `style`
  // prop (lint rule) and so they don't fight useFitText's font-size writes.
  // We also clear line-height when null so toggling back to "auto" works.
  useEffect(() => {
    const el = verseTextRef.current;
    if (!el) return;
    if (useManualSize && state.manualFontSize !== null) {
      el.style.fontSize = `${state.manualFontSize}px`;
    }
    if (state.manualLineHeight !== null) {
      el.style.lineHeight = String(state.manualLineHeight);
    } else {
      el.style.lineHeight = '';
    }
  }, [useManualSize, state.manualFontSize, state.manualLineHeight, verseText]);

  // Resolve the panel component from state.frame. Falls back to Cartouche
  // for any unknown / corrupt value (defensive — verse-url.ts already
  // validates, so this is belt-and-suspenders).
  const PanelComponent = PANEL_COMPONENTS[state.frame] ?? PANEL_COMPONENTS.cartouche;

  return (
    <div
      data-theme={state.theme}
      data-mode={isDark ? 'dark' : 'light'}
      data-frame={state.frame}
      data-corner={state.corner}
      className="canvas-root absolute inset-0"
    >
      {/* Background layer — owns data-bg so the bg-image rules in globals.css
          apply here, and CSS filters (--bg-blur / --bg-brightness) only
          affect the image, not the panel + verse text above it. */}
      <div
        data-bg={state.bg}
        aria-hidden="true"
        className="verse-bg-layer"
      />

      {/* Decorative pattern overlay — tiles a subtle accent-colored motif
          between the bg image and the dim overlay. Renders nothing when
          state.bgPattern === 'none' or opacity === 0. */}
      <PatternOverlay pattern={state.bgPattern} opacityPct={state.bgPatternOpacity} />

      {/* Dim overlay — sits between bg and panel. Opacity comes from
          --bg-dim CSS var (0 by default → fully transparent → invisible). */}
      <div aria-hidden="true" className="verse-bg-dim-overlay" />

      {/* Print-preview overlay — toggle via state.showPrintGuides. Excluded
          from capture + print output; visible only on the live screen. */}
      {state.showPrintGuides && <PrintGuides />}

      {/* Panel-frame wrapper. Inset CSS var injected by VerseDesigner from
          state.panelInsetMm (× 0.5 → percent). */}
      <div className="verse-panel-frame">
        <div className="relative w-full h-full">

          {/* External corner ornaments — overlay shapes whose silhouette has
              rectangular trim corners. Suppressed for 'none' and for round
              silhouettes (quatrefoil / scalloped / starburst). */}
          {showCorners && <CornerOrnaments corner={state.corner} />}

          {/* Panel itself — silhouette + chrome owned by the shape component. */}
          <PanelComponent isDark={isDark}>
            {state.basmala && (
              <p
                dir="rtl"
                className={cn(
                  'text-center text-2xl sm:text-3xl mb-3 text-[color:var(--canvas-text)] flex-shrink-0',
                  fontClass,
                )}
              >
                ﷽
              </p>
            )}

            {state.dividers && state.basmala && <Divider />}

            <div
              ref={fitContainerRef}
              className="flex-1 min-h-0 flex items-center justify-center overflow-hidden"
            >
              <p
                ref={verseTextRef}
                dir="rtl"
                data-verse-shadow={state.verseTextShadow}
                className={cn(
                  // verse-text-content carries letter-spacing / weight /
                  // italic via CSS vars. data-verse-shadow on the same
                  // element drives the text-shadow + gold-foil variants.
                  'verse-text-content text-center leading-loose text-[color:var(--canvas-text)]',
                  fontClass,
                )}
              >
                {verseText || '—'}
              </p>
            </div>

            {state.dividers && state.surahInfo && <Divider />}

            {state.surahInfo && surahMeta && (
              <div
                dir="rtl"
                className="mt-4 text-center font-cairo text-[color:var(--canvas-text)] flex-shrink-0"
              >
                <div className="flex items-center justify-center gap-3 opacity-90">
                  <div className="h-px w-8 bg-[color:var(--accent)]" />
                  <p className="text-base font-semibold tracking-wide">سورة {surahMeta.ar}</p>
                  <div className="h-px w-8 bg-[color:var(--accent)]" />
                </div>
                <p className="text-sm opacity-70 mt-1">{verseLabel}</p>
              </div>
            )}
          </PanelComponent>

        </div>
      </div>
    </div>
  );
}
