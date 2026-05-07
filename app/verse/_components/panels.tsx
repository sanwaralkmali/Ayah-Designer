// Panel-shape catalog (Phase D). Each shape is a React component that owns:
//   • its silhouette (Tailwind ring/border for box-style shapes; SVG <path>
//     for irregular ones)
//   • its panel-internal decorations (tiraz bands, corner brackets, center
//     pillar) — anything that's part of the shape's distinctive look
//   • its content padding / position — irregular shapes shrink the safe
//     interior so the verse text fits inside the silhouette
//
// The shapes consume two CSS variables from VerseDesigner's <style> injection:
//   --panel-bg / --panel-opacity → resolved via verse-panel-bg (HTML) and
//     verse-panel-svg-fill (SVG)
//   --accent → strokes, ring colors, decorative gold lines
//
// External decorations — corner ornaments and decorative dividers between
// basmala/verse/surah-info — live in VerseContents and overlay the panel
// for every shape except 'none'.
//
// SVG note on preserveAspectRatio="none": every irregular shape stretches
// to fill the panel's bounding rectangle, so the panel always covers the
// configured inset area regardless of canvas aspect ratio. On extreme
// ratios (a3-portrait, twitter 3:1) shapes like Quatrefoil and Starburst
// distort visibly, but they remain recognizable. Future polish: add a
// per-shape preserveAspectRatio override + content-area math for
// "always-square" shapes.

'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { PanelShapeId } from '@/lib/zustand/verse-store';

// Picker metadata — Arabic names shown in VerseControls.
export const PANEL_SHAPES: ReadonlyArray<{ id: PanelShapeId; nameAr: string }> = [
  { id: 'cartouche',     nameAr: 'خرطوش (افتراضي)'   },
  { id: 'tablet',        nameAr: 'لوحة بسيطة'        },
  { id: 'mihrab',        nameAr: 'محراب (قوس علوي)'  },
  { id: 'persian-arch',  nameAr: 'قوس فارسي'         },
  { id: 'double-arched', nameAr: 'محرابان'            },
  { id: 'trefoil',       nameAr: 'ثلاثي العقود'       },
  { id: 'octagonal',     nameAr: 'مثمّن'              },
  { id: 'wave',          nameAr: 'موجي'               },
  { id: 'scalloped',     nameAr: 'مزخرف الحواف'      },
  { id: 'lobed',         nameAr: 'ذو فصوص ناعمة'     },
  { id: 'cloud',         nameAr: 'سحابة'              },
  { id: 'quatrefoil',    nameAr: 'رباعي الفصوص'      },
  { id: 'hexafoil',      nameAr: 'سداسي الفصوص'      },
  { id: 'starburst',     nameAr: 'إشعاع نجمي'        },
  { id: 'none',          nameAr: 'بدون إطار'         },
];

export type PanelProps = {
  isDark:   boolean;
  children: ReactNode;
};

// ─── Internal helpers ─────────────────────────────────────────────────────

// Recolorable rub-el-hizb (Unicode glyph U+06DE ۞). Two squares overlapping
// at 45° form an 8-pointed star; a small cream-fill circle marks the centre.
// Both square fills route through var(--accent), so the pendant tracks the
// Phase-C accent override (the legacy /icons/rub-el-hizb.png stayed gold-
// baked under accent override — this fixes that gap).
//
// Exported so VerseContents.CornerOrnaments can also use it for the
// 'rub-el-hizb' corner-picker option (Polish 10).
export function RubElHizb({ className, opacity = 1 }: { className?: string; opacity?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={cn('drop-shadow-md', className)}
      opacity={opacity}
    >
      <g>
        <rect x="20" y="20" width="60" height="60" fill="var(--accent)" />
        <rect x="20" y="20" width="60" height="60" fill="var(--accent)" transform="rotate(45 50 50)" />
        <circle cx="50" cy="50" r="7" fill="#fefcf6" stroke="var(--accent)" strokeWidth={1.5} />
      </g>
    </svg>
  );
}

// Tiraz bands (top + bottom) — rub-el-hizb pendants flanked by gold gradient
// lines. Used by Cartouche only; DoubleArched gets its own pillar instead.
function TirazBands() {
  return (
    <>
      <div aria-hidden="true"
        className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 flex items-center gap-3 z-20">
        <div className="h-px w-14 sm:w-20 bg-gradient-to-r from-transparent via-[color:var(--accent)] to-[color:var(--accent)]" />
        <RubElHizb className="w-8 sm:w-10 h-8 sm:h-10" />
        <div className="h-px w-14 sm:w-20 bg-gradient-to-l from-transparent via-[color:var(--accent)] to-[color:var(--accent)]" />
      </div>
      <div aria-hidden="true"
        className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 flex items-center gap-3 z-20">
        <div className="h-px w-10 sm:w-16 bg-gradient-to-r from-transparent via-[color:var(--accent)] to-[color:var(--accent)]" />
        <RubElHizb className="w-6 sm:w-8 h-6 sm:h-8" opacity={0.85} />
        <div className="h-px w-10 sm:w-16 bg-gradient-to-l from-transparent via-[color:var(--accent)] to-[color:var(--accent)]" />
      </div>
    </>
  );
}

// Sharp gold L-brackets at each interior corner — Tablet's distinctive trim.
function GeometricCornerBrackets() {
  const stroke = 'var(--accent)';
  return (
    <>
      <svg viewBox="0 0 24 24" aria-hidden="true"
        className="absolute top-1 left-1 w-6 sm:w-8 h-6 sm:h-8" fill="none" stroke={stroke} strokeWidth={1.5}>
        <path d="M0 10 L0 0 L10 0" strokeLinecap="square" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true"
        className="absolute top-1 right-1 w-6 sm:w-8 h-6 sm:h-8 -scale-x-100" fill="none" stroke={stroke} strokeWidth={1.5}>
        <path d="M0 10 L0 0 L10 0" strokeLinecap="square" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true"
        className="absolute bottom-1 left-1 w-6 sm:w-8 h-6 sm:h-8 -scale-y-100" fill="none" stroke={stroke} strokeWidth={1.5}>
        <path d="M0 10 L0 0 L10 0" strokeLinecap="square" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true"
        className="absolute bottom-1 right-1 w-6 sm:w-8 h-6 sm:h-8 -scale-x-100 -scale-y-100" fill="none" stroke={stroke} strokeWidth={1.5}>
        <path d="M0 10 L0 0 L10 0" strokeLinecap="square" />
      </svg>
    </>
  );
}

// Round shapes that look wrong when stretched. These render with
// preserveAspectRatio="xMidYMid meet" inside an inscribed-square wrapper
// instead of stretching to fill the panel rectangle. Exported so VerseContents
// can hide corner ornaments — they'd float in dead air against the bg
// outside the silhouette.
//
// Polish 11 additions: hexafoil + cloud (round), lobed (scalloped-edged
// rectangle without rectangular trim corners — same corner-suppression
// rationale as scalloped).
export const ROUND_SHAPES: ReadonlyArray<PanelShapeId> = [
  'quatrefoil', 'scalloped', 'starburst',
  'hexafoil', 'lobed', 'cloud',
];

// Reusable wrapper for SVG-silhouette shapes (everything except Cartouche/Tablet/None).
// Renders the silhouette in an absolutely-positioned SVG layer plus a content
// div positioned over the shape's safe interior.
//
// preserveAspect:
//   • 'none' (default) — SVG stretches to fill the panel rectangle. Best for
//     shapes whose silhouette degrades gracefully under non-uniform scaling
//     (mihrab, octagonal, trefoil, wave, double-arched).
//   • 'xMidYMid meet' — SVG fits inscribed in the panel; the wrapper is a
//     square sized to MIN(panelW, panelH). Used by quatrefoil / scalloped /
//     starburst, which stretch into ovals or distorted stars otherwise.
function SvgShape({
  pathD,
  viewBox = '0 0 100 100',
  contentClassName = 'inset-0 px-8 sm:px-12 py-10 sm:py-14',
  preserveAspect = 'none',
  extra,
  children,
}: {
  pathD:             string;
  viewBox?:          string;
  contentClassName?: string;
  preserveAspect?:   'none' | 'xMidYMid meet';
  /** Optional secondary SVG element rendered under the path (e.g. a pillar line). */
  extra?:            ReactNode;
  children:          ReactNode;
}) {
  const svg = (
    <svg
      viewBox={viewBox}
      preserveAspectRatio={preserveAspect}
      className="absolute inset-0 w-full h-full pointer-events-none verse-panel-svg-shadow"
      aria-hidden="true"
    >
      {extra}
      {/* Stroke + stroke-width come from the .verse-panel-svg-stroke-main
          class so the user's accent picker and frame-stroke slider can drive
          both via CSS vars. vectorEffect keeps the line crisp at any
          capture pixel-ratio. */}
      <path
        d={pathD}
        className="verse-panel-svg-fill verse-panel-svg-stroke-main"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );

  // Aspect-preserving path — the SVG + content both live inside an inscribed
  // square wrapper, so the silhouette stays symmetric on landscape / portrait /
  // banner ratios.
  if (preserveAspect === 'xMidYMid meet') {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative aspect-square h-full max-w-full max-h-full">
          {svg}
          <div className={cn('absolute flex flex-col', contentClassName)}>
            {children}
          </div>
        </div>
      </div>
    );
  }

  // Default: stretch SVG to fill the panel rectangle.
  return (
    <div className="relative w-full h-full">
      {svg}
      <div className={cn('absolute flex flex-col', contentClassName)}>
        {children}
      </div>
    </div>
  );
}

// Generate the polygon-path string for an N-point star inscribed in viewBox 0..100.
// Even vertices sit at radius `outer`, odd at radius `inner`. Phase between
// outer points starts at 12 o'clock so the star reads "up-pointing".
function starPath(points: number, outer: number, inner: number): string {
  const cx = 50, cy = 50;
  const total = points * 2;
  const segments: string[] = [];
  for (let i = 0; i < total; i++) {
    const angle = (i * Math.PI / points) - Math.PI / 2;
    const r = (i % 2 === 0) ? outer : inner;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    segments.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  return segments.join(' ') + ' Z';
}

// ─── 1. Cartouche — Phase A "ornamental" preserved ─────────────────────────

export function CartouchePanel({ isDark, children }: PanelProps) {
  return (
    <>
      <TirazBands />
      <div className="verse-panel-bg verse-panel-shadow relative w-full h-full overflow-hidden rounded-lg ring-[length:var(--frame-stroke,2px)] ring-[color:var(--accent)]">
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-1.5 rounded-md pointer-events-none border',
            isDark ? 'border-[color:var(--accent)]/40' : 'border-[color:var(--accent)]/60',
          )}
        />
        <div className="absolute inset-0 px-8 sm:px-12 py-10 sm:py-14 flex flex-col">
          {children}
        </div>
      </div>
    </>
  );
}

// ─── 2. Tablet — Phase A "geometric" preserved ─────────────────────────────

export function TabletPanel({ children }: PanelProps) {
  return (
    <div className="verse-panel-bg verse-panel-shadow relative w-full h-full overflow-hidden rounded-sm ring-[length:var(--frame-stroke,1px)] ring-[color:var(--accent)]/70">
      <GeometricCornerBrackets />
      <div className="absolute inset-0 px-8 sm:px-12 py-10 sm:py-14 flex flex-col">
        {children}
      </div>
    </div>
  );
}

// ─── 3. Mihrab — arched top, rectangular bottom ────────────────────────────

export function MihrabPanel({ children }: PanelProps) {
  // Cubic bezier from (0,40) to (100,40) with control points pulling up to
  // y≈5, producing a smooth arched top. Springline at y=40.
  const path = 'M 0 100 L 0 40 C 0 5 100 5 100 40 L 100 100 Z';
  return (
    <SvgShape
      pathD={path}
      // Content sits in the lower 60% (below springline) plus a bit above
      // for basmala. Padded inward to keep text away from the curved top.
      contentClassName="inset-x-0 bottom-0 top-[28%] px-8 sm:px-12 pb-10 sm:pb-14 pt-2"
    >
      {children}
    </SvgShape>
  );
}

// ─── 4. Octagonal — chamfered corners ──────────────────────────────────────

export function OctagonalPanel({ children }: PanelProps) {
  // 12% chamfer on each corner. Trace clockwise from top-left.
  const path = 'M 12 0 L 88 0 L 100 12 L 100 88 L 88 100 L 12 100 L 0 88 L 0 12 Z';
  return (
    <SvgShape
      pathD={path}
      contentClassName="inset-[5%] px-6 sm:px-10 py-8 sm:py-12"
    >
      {children}
    </SvgShape>
  );
}

// ─── 5. Scalloped — outward bumps along all 4 edges ────────────────────────

export function ScallopedPanel({ children }: PanelProps) {
  // 5 bumps per edge, each bulging outward by 5 units beyond the 100×100 box.
  // ViewBox enlarged to -5..105 so the bumps don't get clipped.
  const path = `
    M 0 0
    Q 10 -5 20 0 Q 30 -5 40 0 Q 50 -5 60 0 Q 70 -5 80 0 Q 90 -5 100 0
    Q 105 10 100 20 Q 105 30 100 40 Q 105 50 100 60 Q 105 70 100 80 Q 105 90 100 100
    Q 90 105 80 100 Q 70 105 60 100 Q 50 105 40 100 Q 30 105 20 100 Q 10 105 0 100
    Q -5 90 0 80 Q -5 70 0 60 Q -5 50 0 40 Q -5 30 0 20 Q -5 10 0 0
    Z
  `;
  return (
    <SvgShape
      pathD={path}
      viewBox="-5 -5 110 110"
      // Content inset more aggressively — the bumps eat the outer 8% safe zone.
      contentClassName="inset-[10%] px-6 sm:px-10 py-8 sm:py-12"
    >
      {children}
    </SvgShape>
  );
}

// ─── 6. Quatrefoil — four-lobed clover ─────────────────────────────────────

export function QuatrefoilPanel({ children }: PanelProps) {
  // 4 cubic-bezier lobes (one per cardinal direction). Each lobe peaks
  // outside the 100×100 box, giving the cloverleaf silhouette.
  const path = `
    M 50 0
    C 70 0 80 -10 100 10
    C 110 30 80 50 100 50
    C 80 50 110 70 100 90
    C 80 110 70 100 50 100
    C 30 100 20 110 0 90
    C -10 70 20 50 0 50
    C 20 50 -10 30 0 10
    C 20 -10 30 0 50 0
    Z
  `;
  return (
    <SvgShape
      pathD={path}
      viewBox="-10 -10 120 120"
      // Aspect-preserve so the clover stays a clover on landscape / portrait /
      // banner. Content area sits in the central square of the inscribed shape.
      preserveAspect="xMidYMid meet"
      contentClassName="inset-[18%] px-2 py-4"
    >
      {children}
    </SvgShape>
  );
}

// ─── 7. Trefoil — three small arches at top ────────────────────────────────

export function TrefoilPanel({ children }: PanelProps) {
  // Three arches across the top: each ~33% wide. Springline y=30.
  const path = `
    M 0 100 L 0 30
    Q 0 0 16 0 Q 33 0 33 30
    Q 33 0 50 0 Q 67 0 67 30
    Q 67 0 83 0 Q 100 0 100 30
    L 100 100 Z
  `;
  return (
    <SvgShape
      pathD={path}
      contentClassName="inset-x-0 bottom-0 top-[35%] px-8 sm:px-12 pb-10 sm:pb-14 pt-2"
    >
      {children}
    </SvgShape>
  );
}

// ─── 8. Wave — sinusoidal top + bottom edges ───────────────────────────────

export function WavePanel({ children }: PanelProps) {
  // Cubic bezier waves on top + bottom. Three crests/troughs each, amplitude ~8.
  const path = `
    M 0 8
    C 16 -2 33 18 50 8 C 67 -2 84 18 100 8
    L 100 92
    C 84 102 67 82 50 92 C 33 102 16 82 0 92
    Z
  `;
  return (
    <SvgShape
      pathD={path}
      contentClassName="inset-x-0 inset-y-[12%] px-8 sm:px-12 py-2"
    >
      {children}
    </SvgShape>
  );
}

// ─── 9. Starburst — 16-point star ──────────────────────────────────────────

export function StarburstPanel({ children }: PanelProps) {
  // 16-point star: outer radius 50 (touches viewBox edges), inner 38.
  const path = starPath(16, 50, 38);
  return (
    <SvgShape
      pathD={path}
      // Aspect-preserve so star points stay equilateral on every ratio.
      // Tight inset because the points eat most of the inscribed-square corners.
      preserveAspect="xMidYMid meet"
      contentClassName="inset-[22%] px-2 py-2"
    >
      {children}
    </SvgShape>
  );
}

// ─── 10. DoubleArched — two side-by-side mihrabs ───────────────────────────

export function DoubleArchedPanel({ children }: PanelProps) {
  // Two cubic-bezier arches. Both peak near y=5; springline y=35. The center
  // dip at x=50 reaches y=35 between the two arches, creating two distinct
  // mihrab silhouettes joined at the springline.
  const path = `
    M 0 100 L 0 35
    C 0 5 50 5 50 35
    C 50 5 100 5 100 35
    L 100 100 Z
  `;
  // Optional center pillar — a thin gold line from the dip down to the floor.
  const pillar = (
    <line
      x1="50" y1="35" x2="50" y2="100"
      stroke="var(--accent)"
      strokeWidth={1}
      strokeOpacity={0.5}
      vectorEffect="non-scaling-stroke"
    />
  );
  return (
    <SvgShape
      pathD={path}
      extra={pillar}
      contentClassName="inset-x-0 bottom-0 top-[35%] px-6 sm:px-10 pb-8 sm:pb-12 pt-2"
    >
      {children}
    </SvgShape>
  );
}

// ─── Polish round 11 — curvy / irregular shapes ────────────────────────────

// Build an N-lobed convex path inscribed in viewBox 0..100. Vertices land at
// `baseR` from centre; each lobe peaks at `baseR + bulge` along the arc
// midpoint. Used by hexafoil (6 lobes) and cloud (8 lobes with varied
// bulges).
function makeLobedRingPath(
  lobes:  number,
  baseR:  number,
  bulges: ReadonlyArray<number>,
): string {
  const cx = 50, cy = 50;
  const seg: string[] = [];
  for (let i = 0; i <= lobes; i++) {
    const angle = (i * 2 * Math.PI / lobes) - Math.PI / 2;
    const x = cx + baseR * Math.cos(angle);
    const y = cy + baseR * Math.sin(angle);
    if (i === 0) {
      seg.push(`M ${x.toFixed(2)} ${y.toFixed(2)}`);
    } else {
      const peakAngle = ((i - 0.5) * 2 * Math.PI / lobes) - Math.PI / 2;
      const peakR    = baseR + (bulges[(i - 1) % bulges.length] ?? bulges[0] ?? 0);
      const peakX    = cx + peakR * Math.cos(peakAngle);
      const peakY    = cy + peakR * Math.sin(peakAngle);
      seg.push(`Q ${peakX.toFixed(2)} ${peakY.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  return seg.join(' ') + ' Z';
}

// Build a rectangular cartouche where each edge has `lobesPerSide` outward
// bumps. Used by lobed (3-per-side) — gentler than scalloped's 5-per-side.
// ViewBox should be expanded by `bulge` on all four sides so the lobes are
// visible (e.g., `-10 -10 120 120` for bulge=10).
function makeLobedCartouchePath(lobesPerSide: number, bulge: number): string {
  const segments: string[] = ['M 0 0'];
  for (let i = 1; i <= lobesPerSide; i++) {
    const t     = i / lobesPerSide;
    const tPrev = (i - 1) / lobesPerSide;
    const peakX = 100 * (tPrev + t) / 2;
    segments.push(`Q ${peakX.toFixed(2)} ${(-bulge).toFixed(2)} ${(100 * t).toFixed(2)} 0`);
  }
  for (let i = 1; i <= lobesPerSide; i++) {
    const t     = i / lobesPerSide;
    const tPrev = (i - 1) / lobesPerSide;
    const peakY = 100 * (tPrev + t) / 2;
    segments.push(`Q ${(100 + bulge).toFixed(2)} ${peakY.toFixed(2)} 100 ${(100 * t).toFixed(2)}`);
  }
  for (let i = 1; i <= lobesPerSide; i++) {
    const t     = i / lobesPerSide;
    const tPrev = (i - 1) / lobesPerSide;
    const peakX = 100 * (1 - (tPrev + t) / 2);
    segments.push(`Q ${peakX.toFixed(2)} ${(100 + bulge).toFixed(2)} ${(100 * (1 - t)).toFixed(2)} 100`);
  }
  for (let i = 1; i <= lobesPerSide; i++) {
    const t     = i / lobesPerSide;
    const tPrev = (i - 1) / lobesPerSide;
    const peakY = 100 * (1 - (tPrev + t) / 2);
    segments.push(`Q ${(-bulge).toFixed(2)} ${peakY.toFixed(2)} 0 ${(100 * (1 - t)).toFixed(2)}`);
  }
  segments.push('Z');
  return segments.join(' ');
}

const HEXAFOIL_PATH = makeLobedRingPath(6, 28, [22]);
// Eight irregular lobes with varied bulges — feels organic / cloud-like.
const CLOUD_PATH    = makeLobedRingPath(8, 32, [12, 17, 11, 19, 14, 18, 13, 16]);
const LOBED_PATH    = makeLobedCartouchePath(3, 8);

// 11. Persian-arch — pointed onion-dome top, rectangular bottom. The two
// cubic curves meet at (50, 0) with mirrored tangent vectors that produce
// a smooth taper. Sharper than mihrab's broad arch; reads as a Persian
// dome silhouette.
export function PersianArchPanel({ children }: PanelProps) {
  const path = 'M 0 100 L 0 35 C 0 18 28 6 50 0 C 72 6 100 18 100 35 L 100 100 Z';
  return (
    <SvgShape
      pathD={path}
      contentClassName="inset-x-0 bottom-0 top-[28%] px-8 sm:px-12 pb-10 sm:pb-14 pt-2"
    >
      {children}
    </SvgShape>
  );
}

// 12. Hexafoil — 6-petal flower, aspect-preserving like quatrefoil but with
// 6 lobes for a denser rosette feel. Common Islamic-architecture motif.
export function HexafoilPanel({ children }: PanelProps) {
  return (
    <SvgShape
      pathD={HEXAFOIL_PATH}
      preserveAspect="xMidYMid meet"
      contentClassName="inset-[20%] px-2 py-4"
    >
      {children}
    </SvgShape>
  );
}

// 13. Lobed — gentle 3-lobe-per-side cartouche. Larger, fewer lobes than
// scalloped's 5-per-side — reads as organic/manuscript instead of stamp-like.
export function LobedPanel({ children }: PanelProps) {
  return (
    <SvgShape
      pathD={LOBED_PATH}
      viewBox="-10 -10 120 120"
      contentClassName="inset-[12%] px-6 sm:px-10 py-8 sm:py-12"
    >
      {children}
    </SvgShape>
  );
}

// 14. Cloud — irregular 8-lobed blob with varied bulges. Whimsical, organic;
// pairs well with photo backgrounds for a soft / dreamy graduation feel.
export function CloudPanel({ children }: PanelProps) {
  return (
    <SvgShape
      pathD={CLOUD_PATH}
      preserveAspect="xMidYMid meet"
      contentClassName="inset-[22%] px-2 py-4"
    >
      {children}
    </SvgShape>
  );
}

// ─── 11. None — verse floats on bg ─────────────────────────────────────────

export function NonePanel({ children }: PanelProps) {
  // No silhouette, no ring, no shadow. Verse text sits directly on the bg
  // layer. Designers using this should bump bgDim or pick text color carefully
  // to keep the verse legible — there's no panel to provide contrast.
  return (
    <div className="absolute inset-0 px-8 sm:px-12 py-10 sm:py-14 flex flex-col">
      {children}
    </div>
  );
}

// ─── Dispatcher map ────────────────────────────────────────────────────────

export const PANEL_COMPONENTS: Record<PanelShapeId, React.FC<PanelProps>> = {
  cartouche:       CartouchePanel,
  tablet:          TabletPanel,
  mihrab:          MihrabPanel,
  octagonal:       OctagonalPanel,
  scalloped:       ScallopedPanel,
  quatrefoil:      QuatrefoilPanel,
  trefoil:         TrefoilPanel,
  wave:            WavePanel,
  starburst:       StarburstPanel,
  'double-arched': DoubleArchedPanel,
  // Polish round 11
  'persian-arch':  PersianArchPanel,
  hexafoil:        HexafoilPanel,
  lobed:           LobedPanel,
  cloud:           CloudPanel,
  none:            NonePanel,
};
