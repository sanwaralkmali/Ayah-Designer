// Verse-card store — independent slice (locking item #2 from Phase 2 brief).
// Do NOT unify with cert-store.ts under a discriminated union; the slices
// genuinely diverge field-by-field and unification rots after 30 days.
//
// Canonicality split (ARCHITECTURE.md §3.1):
//   • shareable fields → URL params (round-trip via lib/zustand/url-sync.ts)
//   • PII (dedicatee)  → Zustand only, never URL
//   • ephemeral UI     → Zustand only

import { create } from 'zustand';
import type { FontId } from '@/data/font-stack';
import type { ThemeId, RatioId, CornerOrnamentId } from '@/data';

// Panel-shape silhouette (Phase D). Was previously FrameId with 3 values
// ('ornamental' | 'geometric' | 'none') in Phase A; now an 11-shape catalog.
// Migration mapping in VERSE_INITIAL + presets.ts:
//   'ornamental' → 'cartouche'
//   'geometric'  → 'tablet'
//   'none'       → 'none'
export type PanelShapeId =
  | 'cartouche'      // Phase A "ornamental" — double gold ring + tiraz bands
  | 'tablet'         // Phase A "geometric" — single ring + corner brackets
  | 'mihrab'         // arched top, rectangular bottom (doorway)
  | 'octagonal'      // 8-sided with chamfered corners
  | 'scalloped'      // outward bumps along all 4 edges
  | 'quatrefoil'     // 4-lobed clover (preserves aspect)
  | 'trefoil'        // 3 small arches at top, rectangle below
  | 'wave'           // sinusoidal top + bottom edges
  | 'starburst'      // 16-point star (preserves aspect)
  | 'double-arched'  // two mihrabs side-by-side
  // Polish round 11 — curvy / irregular shapes for richer designs
  | 'persian-arch'   // pointed onion-dome top, rectangular bottom
  | 'hexafoil'       // 6-petal flower (preserves aspect)
  | 'lobed'          // gentle 3-lobe-per-side cartouche (organic)
  | 'cloud'          // irregular cloud-like blob with varied lobes (preserves aspect)
  | 'none';          // no panel chrome — verse floats on bg

// Backward-compat alias — kept so verse-url.ts and presets.ts keep typechecking
// during the transition. New code should reach for PanelShapeId directly.
export type FrameId = PanelShapeId;

// Decorative pattern that overlays the bg image (between bg layer and panel).
// 'none' renders nothing; the other four are SVG <pattern>-tile motifs that
// scale with the user's --accent color. Used to add subtle Islamic-design
// texture to busy or plain photo backgrounds.
export type BgPatternId = 'none' | 'diamonds' | 'dots' | 'weave' | 'arabesque';

// Where the rendered verse text comes from:
//   • 'corpus' (default) — server fetches the verse from the Tanzil JSON
//     using state.surah + state.ayahFrom..ayahTo. The original R5 invariant.
//   • 'manual' — user types or pastes their own text into a textarea. The
//     surah/ayah numbers still drive the citation label (when surahInfo
//     is on) but no longer drive the rendered verse content.
export type VerseSource = 'corpus' | 'manual';

export type VerseFontStyle = 'normal' | 'italic';
export type VerseShadowId  = 'none' | 'soft' | 'crisp' | 'gold-foil';

export type VerseState = {
  // ── shareable (URL-canonical) ──────────────────────────────────────────
  surah:    number;            // 1..114
  ayahFrom: number;
  ayahTo:   number;            // ayahTo >= ayahFrom; clamped to surah length by validator
  // Verse-text source — corpus (server-fetched from Tanzil JSON, R5) or
  // manual (user-typed). When 'manual', VerseDesigner falls back to
  // state.manualVerseText instead of the server-fetched verseText prop.
  verseSource:     VerseSource;
  manualVerseText: string;
  bg:       string;            // BackgroundId — loose typed for legacy interop
  font:     FontId;
  color:    string;            // hex without '#' for URL compactness
  ratio:    RatioId;
  frame:    PanelShapeId;      // panel silhouette — see PanelShapeId comment
  corner:   CornerOrnamentId;
  basmala:  boolean;
  surahInfo: boolean;
  dividers: boolean;
  darkMode: boolean;           // per-design toggle (replaces legacy auto-derive)
  // Panel margins in mm — independent on each axis so the frame can be
  // resized horizontally and vertically apart. Each maps to its own CSS var
  // in VerseDesigner's <style> injection (--panel-inset-x, --panel-inset-y),
  // consumed by .verse-panel-frame in globals.css.
  panelInsetXMm:    number;
  panelInsetYMm:    number;
  panelOpacity:     number;
  // Frame stroke thickness in px — controls every "main" frame line: cartouche
  // double-ring outer, tablet single ring, every SVG-silhouette outline. Detail
  // strokes (corner brackets, divider diamonds, ornament centres) stay fixed.
  frameStrokePx:    number;
  // Panel-shadow intensity (0..100). 0 = no shadow (flat design), 100 = strong
  // depth. Maps in VerseDesigner to two CSS vars (blur radius + black alpha)
  // consumed by .verse-panel-shadow (HTML box-shadow on Cartouche/Tablet) and
  // .verse-panel-svg-shadow (filter: drop-shadow on the SvgShape SVG).
  panelShadowIntensity: number;
  // Corner ornament scale as a percentage. 100 = the default size (36 px on
  // mobile, 48 px ≥ sm breakpoint). 50 ≈ tiny accents, 200 ≈ bold medallions
  // at every corner. Tiraz pendants on Cartouche stay fixed — they're a
  // shape-internal decoration, not a corner ornament.
  cornerScale:      number;
  // Corner ornament offset in px. Negative pushes ornaments OUTSIDE the
  // panel rectangle (the default; matches the prior `-top-2` overhang).
  // Zero aligns the corner of the ornament with the panel corner.
  // Positive pulls ornaments INSIDE the panel — overlapping the verse area
  // for an artistic interleave.
  cornerOffsetPx:   number;
  manualFontSize:   number | null;
  manualLineHeight: number | null;
  // Background readability controls (Phase B). Integers for clean URL round-trip.
  // bgDim: 0..80 — dark overlay opacity as a percent.
  // bgBlur: 0..8 — Gaussian blur radius in px applied to the bg image only.
  // bgBrightness: 60..140 — CSS brightness() filter as a percent.
  bgDim:        number;
  bgBlur:       number;
  bgBrightness: number;
  // Decorative pattern overlay (between bg image and panel). 'none' is the
  // default; the other variants tile a subtle accent-colored motif over
  // the bg. patternOpacity (0..60 percent) controls visibility — too high
  // and the pattern competes with the verse text.
  bgPattern:        BgPatternId;
  bgPatternOpacity: number;
  // Verse typography effects (Phase C). All scoped to the verse-text element
  // (not basmala / surah-info) — see VerseContents.tsx data-verse-shadow.
  // verseLetterSpacing: hundredths of em (range -10..20 → -0.10em..+0.20em).
  // verseFontWeight:    400 / 500 / 600 / 700 — must exist in next/font weights.
  // verseFontStyle:     'normal' | 'italic'.
  // verseTextShadow:    legibility / decorative shadow variant.
  // accentColor:        hex string (no #) overriding the data-theme --accent;
  //                     null = use the current theme's gold/silver/copper.
  verseLetterSpacing: number;
  verseFontWeight:    400 | 500 | 600 | 700;
  verseFontStyle:     VerseFontStyle;
  verseTextShadow:    VerseShadowId;
  // Text outline/stroke — pairs well with photo backgrounds for legibility,
  // and stacks with the gold-foil shadow for a "carved into a panel" effect.
  // Width 0 means no outline (verse text renders as a solid colour fill).
  // Width 1..3 px draws a stroke around every glyph in the chosen colour.
  verseTextStrokePx:    number;
  verseTextStrokeColor: string;          // hex without '#', default 'ffffff'
  accentColor:        string | null;
  theme:    ThemeId;

  // ── PII / Zustand-only ────────────────────────────────────────────────
  dedicatee: string;
  showName:  boolean;          // wired but defaults false (matches references)

  // ── ephemeral UI ──────────────────────────────────────────────────────
  surahPickerOpen:  boolean;
  validationError:  string | null;
  fitScale:         number;    // current screen-zoom transform
  lastAutoFontSize: number | null;
  // Phase F polish — preview-only print trim + safe-area guides. Never
  // URL-synced (preview tool, not a design property) and never captured
  // (data-no-capture filter excludes the overlay from PNG / PDF output).
  showPrintGuides:  boolean;
};

export type VerseActions = {
  set:   (partial: Partial<VerseState>) => void;
  reset: () => void;
};

const INITIAL: VerseState = {
  surah:    1,
  ayahFrom: 1,
  ayahTo:   1,
  verseSource:     'corpus',
  manualVerseText: '',
  bg:       'none',
  font:     'amiri',
  color:    '1a6b3c',
  ratio:    'landscape',
  // Default panel + corner. Phase D renamed 'ornamental' → 'cartouche' but
  // the visual is identical (double gold ring + tiraz bands), so existing
  // share-links without `?frame=` still produce the same render.
  frame:    'cartouche',
  corner:   'colored-star',
  basmala:  true,
  surahInfo: false,
  dividers: false,
  darkMode: false,
  panelInsetXMm:    22,
  panelInsetYMm:    22,
  panelOpacity:     1.0,
  frameStrokePx:    2,
  panelShadowIntensity: 50,
  cornerScale:      100,
  cornerOffsetPx:   -8,
  manualFontSize:   null,
  manualLineHeight: null,
  bgDim:        0,
  bgBlur:       0,
  bgBrightness: 100,
  bgPattern:        'none',
  bgPatternOpacity: 25,
  verseLetterSpacing: 0,
  verseFontWeight:    400,
  verseFontStyle:     'normal',
  verseTextShadow:    'none',
  verseTextStrokePx:    0,
  verseTextStrokeColor: 'ffffff',
  accentColor:        null,
  theme:    'green',
  dedicatee: '',
  showName:  false,
  surahPickerOpen:  false,
  validationError:  null,
  fitScale:         1,
  lastAutoFontSize: null,
  showPrintGuides:  false,
};

export const useVerseStore = create<VerseState & VerseActions>((set) => ({
  ...INITIAL,
  set:   (partial) => set((s) => ({ ...s, ...partial })),
  reset: () => set(INITIAL),
}));

export const VERSE_INITIAL = INITIAL;
