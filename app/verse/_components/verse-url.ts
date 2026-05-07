// VerseState ⇆ URL serializer/parser pair. Consumed by useURLSync inside
// <VerseDesigner>. Schema is locked in ARCHITECTURE.md §3.3 — short keys
// (`from`, `to`) are deliberate to keep share-links compact.
//
// Conventions:
//   • Booleans encode as "0"/"1" (one char) — `?basmala=0`, not `?basmala=false`.
//   • Color is hex without "#" — `?color=7a1f1f`, not `?color=%237a1f1f`.
//   • Default values are OMITTED — a fresh /verse URL is empty; a custom
//     design is dense. Diffing two share-links shows only what changed.

import { VERSE_INITIAL, type VerseState } from '@/lib/zustand/verse-store';
import { SURAHS } from '@/data';
import type { FontId } from '@/data/font-stack';
import type { ThemeId, RatioId, CornerOrnamentId } from '@/data';
import type { PanelShapeId, VerseFontStyle, VerseShadowId, BgPatternId } from '@/lib/zustand/verse-store';

const FONT_IDS:   ReadonlyArray<FontId>   = [
  'amiri', 'scheherazade', 'noto-naskh', 'lateef', 'cairo', 'aref-ruqaa',
  'reem-kufi', 'tajawal', 'markazi', 'el-messiri', 'mirza',
  'katibeh', 'noto-kufi', 'noto-nastaliq', 'rakkas', 'vazirmatn',
  'harmattan', 'lalezar', 'gulzar',
  'aref-ruqaa-ink', 'ibm-plex', 'reem-kufi-ink',
];
const FRAME_IDS:  ReadonlyArray<PanelShapeId> = [
  'cartouche', 'tablet', 'mihrab', 'octagonal', 'scalloped', 'quatrefoil',
  'trefoil', 'wave', 'starburst', 'double-arched',
  'persian-arch', 'hexafoil', 'lobed', 'cloud',
  'none',
];
const RATIO_IDS:  ReadonlyArray<RatioId>  = [
  'portrait', 'landscape', 'square', 'a3-portrait', 'a3-landscape',
  'a5-portrait', 'instagram', 'story', 'twitter',
];
const CORNER_IDS: ReadonlyArray<CornerOrnamentId> = [
  'classic', 'ornament', 'colored-star', 'outline-star', 'rosette',
  'gold-star', 'islamic-star', 'bismillah', 'rub-el-hizb', 'mihrab', 'none',
];
const THEME_IDS:  ReadonlyArray<ThemeId>  = [
  'green', 'blue', 'purple', 'teal', 'gold', 'white-gold', 'white', 'brown',
  'white-minimal', 'emerald', 'turquoise', 'crimson', 'midnight', 'rose-gold',
  'forest', 'sand', 'burgundy',
];

const HEX_RE = /^[0-9a-fA-F]{6}$/;
const VERSE_FONT_STYLES: ReadonlyArray<VerseFontStyle> = ['normal', 'italic'];
const VERSE_SHADOWS:     ReadonlyArray<VerseShadowId>  = ['none', 'soft', 'crisp', 'gold-foil'];
const VERSE_FONT_WEIGHTS: ReadonlyArray<400 | 500 | 600 | 700> = [400, 500, 600, 700];
const BG_PATTERN_IDS: ReadonlyArray<BgPatternId> = ['none', 'diamonds', 'dots', 'weave', 'arabesque'];

function setIfNonDefault<K extends keyof VerseState>(
  p: URLSearchParams,
  key: string,
  v: VerseState[K],
  d: VerseState[K],
  encode: (v: VerseState[K]) => string = String,
): void {
  if (v !== d) p.set(key, encode(v));
}

export function serializeVerse(s: VerseState): URLSearchParams {
  const p = new URLSearchParams();

  // Citation
  setIfNonDefault(p, 'surah',    s.surah,    VERSE_INITIAL.surah);
  setIfNonDefault(p, 'from',     s.ayahFrom, VERSE_INITIAL.ayahFrom);
  setIfNonDefault(p, 'to',       s.ayahTo,   VERSE_INITIAL.ayahTo);

  // Verse-source toggle. When 'manual', the user-typed text rides along in
  // ?text=. Length is capped at 1500 chars so a particularly long passage
  // doesn't blow past common URL limits (Chrome safe ~32 KB, but we stay
  // conservative since this URL also carries 25+ other params).
  if (s.verseSource === 'manual') {
    p.set('src', 'manual');
    if (s.manualVerseText) {
      p.set('text', s.manualVerseText.slice(0, 1500));
    }
  }

  // Design — bg now round-trips even for custom uploads (`upload-<uuid>`).
  // IndexedDB persistence (lib/uploads/idb.ts) means the same browser can
  // rehydrate the blob on reload, so saved designs preserve their photos.
  // Other browsers viewing a shared link fall back to the default bg
  // (their IDB doesn't have the id) — same outcome as before, with a
  // visible upload-id in the URL instead of silent omission.
  setIfNonDefault(p, 'bg',     s.bg,       VERSE_INITIAL.bg);
  setIfNonDefault(p, 'font',     s.font,     VERSE_INITIAL.font);
  setIfNonDefault(p, 'color',    s.color,    VERSE_INITIAL.color);
  setIfNonDefault(p, 'theme',    s.theme,    VERSE_INITIAL.theme);
  setIfNonDefault(p, 'ratio',    s.ratio,    VERSE_INITIAL.ratio);
  setIfNonDefault(p, 'frame',    s.frame,    VERSE_INITIAL.frame);
  setIfNonDefault(p, 'corner',   s.corner,   VERSE_INITIAL.corner);

  // Background readability sliders (Phase B). Short URL keys.
  setIfNonDefault(p, 'dim',      s.bgDim,        VERSE_INITIAL.bgDim);
  setIfNonDefault(p, 'blur',     s.bgBlur,       VERSE_INITIAL.bgBlur);
  setIfNonDefault(p, 'bright',   s.bgBrightness, VERSE_INITIAL.bgBrightness);

  // Panel inset per axis (Phase F polish — width + height independent).
  setIfNonDefault(p, 'ix',       s.panelInsetXMm, VERSE_INITIAL.panelInsetXMm);
  setIfNonDefault(p, 'iy',       s.panelInsetYMm, VERSE_INITIAL.panelInsetYMm);

  // Frame stroke thickness — single px value across rings + SVG silhouettes.
  setIfNonDefault(p, 'fs',       s.frameStrokePx, VERSE_INITIAL.frameStrokePx);

  // Panel-shadow intensity (0..100).
  setIfNonDefault(p, 'ps',       s.panelShadowIntensity, VERSE_INITIAL.panelShadowIntensity);

  // Corner ornament scale (50..200 percent).
  setIfNonDefault(p, 'cs',       s.cornerScale,   VERSE_INITIAL.cornerScale);

  // Corner ornament offset in px (-20..+20). Signed integer in URL.
  setIfNonDefault(p, 'co',       s.cornerOffsetPx, VERSE_INITIAL.cornerOffsetPx);

  // Decorative bg-pattern overlay.
  setIfNonDefault(p, 'pat',      s.bgPattern,        VERSE_INITIAL.bgPattern);
  setIfNonDefault(p, 'patOp',    s.bgPatternOpacity, VERSE_INITIAL.bgPatternOpacity);

  // Verse typography effects (Phase C). Short URL keys.
  setIfNonDefault(p, 'ls',       s.verseLetterSpacing, VERSE_INITIAL.verseLetterSpacing);
  setIfNonDefault(p, 'fw',       s.verseFontWeight,    VERSE_INITIAL.verseFontWeight);
  setIfNonDefault(p, 'fst',      s.verseFontStyle,     VERSE_INITIAL.verseFontStyle);
  setIfNonDefault(p, 'ts',       s.verseTextShadow,    VERSE_INITIAL.verseTextShadow);
  setIfNonDefault(p, 'tk',       s.verseTextStrokePx,  VERSE_INITIAL.verseTextStrokePx);
  setIfNonDefault(p, 'tkc',      s.verseTextStrokeColor, VERSE_INITIAL.verseTextStrokeColor);
  if (s.accentColor !== null) p.set('accent', s.accentColor);

  // Toggles — encode as "1" when truthy and non-default
  if (s.basmala   !== VERSE_INITIAL.basmala)   p.set('basmala',   s.basmala   ? '1' : '0');
  if (s.surahInfo !== VERSE_INITIAL.surahInfo) p.set('surahInfo', s.surahInfo ? '1' : '0');
  if (s.dividers  !== VERSE_INITIAL.dividers)  p.set('dividers',  s.dividers  ? '1' : '0');
  if (s.darkMode  !== VERSE_INITIAL.darkMode)  p.set('dark',      s.darkMode  ? '1' : '0');

  return p;
}

function pickInt(v: string | null, lo: number, hi: number): number | undefined {
  if (v === null) return undefined;
  const n = parseInt(v, 10);
  return Number.isInteger(n) && n >= lo && n <= hi ? n : undefined;
}

function pickBool(v: string | null): boolean | undefined {
  if (v === null) return undefined;
  if (v === '1' || v === 'true')  return true;
  if (v === '0' || v === 'false') return false;
  return undefined;
}

function pickEnum<T extends string>(v: string | null, allowed: ReadonlyArray<T>): T | undefined {
  if (v === null) return undefined;
  return (allowed as ReadonlyArray<string>).includes(v) ? (v as T) : undefined;
}

export function parseVerse(p: URLSearchParams): Partial<VerseState> {
  const out: Partial<VerseState> = {};

  // Verse-source toggle. Presence of ?src=manual flips the source; ?text=
  // populates the manual text. Both fields can independently appear in
  // either mode (someone might be in manual mode with empty text).
  if (p.get('src') === 'manual') out.verseSource = 'manual';
  const text = p.get('text');
  if (text !== null) out.manualVerseText = text.slice(0, 1500);

  // Citation — surah validated against 1..114; ayah ranges validated against the surah's ayah count
  const surah = pickInt(p.get('surah'), 1, 114);
  if (surah !== undefined) out.surah = surah;

  const surahMeta = SURAHS.find((s) => s.number === (out.surah ?? VERSE_INITIAL.surah));
  const maxAyah = surahMeta?.ayahs ?? 1;
  const from = pickInt(p.get('from'), 1, maxAyah);
  if (from !== undefined) out.ayahFrom = from;
  const to = pickInt(p.get('to'), from ?? 1, maxAyah);
  if (to !== undefined) out.ayahTo = to;

  // Design
  const bg = p.get('bg');
  if (bg) out.bg = bg;          // background id is open-ended (user uploads); validated downstream

  const font = pickEnum(p.get('font'), FONT_IDS);
  if (font) out.font = font;

  const color = p.get('color');
  if (color && HEX_RE.test(color)) out.color = color;

  const theme = pickEnum(p.get('theme'), THEME_IDS);
  if (theme) out.theme = theme;

  const ratio = pickEnum(p.get('ratio'), RATIO_IDS);
  if (ratio) out.ratio = ratio;

  const frame = pickEnum(p.get('frame'), FRAME_IDS);
  if (frame) out.frame = frame;

  const corner = pickEnum(p.get('corner'), CORNER_IDS);
  if (corner) out.corner = corner;

  // Background readability sliders (Phase B). Clamped to the same ranges
  // the UI sliders enforce so a tampered URL can't break the CSS calc.
  const dim    = pickInt(p.get('dim'),    0,  80);   if (dim    !== undefined) out.bgDim        = dim;
  const blur   = pickInt(p.get('blur'),   0,  8);    if (blur   !== undefined) out.bgBlur       = blur;
  const bright = pickInt(p.get('bright'), 60, 140);  if (bright !== undefined) out.bgBrightness = bright;

  // Panel inset per axis (Phase F polish). Range mirrors the UI slider.
  const ix = pickInt(p.get('ix'), 0, 150);
  if (ix !== undefined) out.panelInsetXMm = ix;
  const iy = pickInt(p.get('iy'), 0, 150);
  if (iy !== undefined) out.panelInsetYMm = iy;

  // Frame stroke thickness in px (1-6). Visual cap at 6 — past that the ring
  // dominates the design and the panel reads as "border with a verse".
  const fs = pickInt(p.get('fs'), 1, 6);
  if (fs !== undefined) out.frameStrokePx = fs;

  // Panel-shadow intensity (0..100).
  const ps = pickInt(p.get('ps'), 0, 100);
  if (ps !== undefined) out.panelShadowIntensity = ps;

  // Corner ornament scale percentage (50..200).
  const cs = pickInt(p.get('cs'), 50, 200);
  if (cs !== undefined) out.cornerScale = cs;

  // Corner ornament offset in px (-20..+20). pickInt accepts negative bounds.
  const co = pickInt(p.get('co'), -20, 20);
  if (co !== undefined) out.cornerOffsetPx = co;

  // Decorative bg-pattern overlay.
  const pat = pickEnum(p.get('pat'), BG_PATTERN_IDS);
  if (pat) out.bgPattern = pat;
  const patOp = pickInt(p.get('patOp'), 0, 60);
  if (patOp !== undefined) out.bgPatternOpacity = patOp;

  // Verse typography effects (Phase C). Letter-spacing is hundredths of em
  // so the URL stays integer-only; range mirrors the slider min/max.
  const ls = pickInt(p.get('ls'), -10, 20);
  if (ls !== undefined) out.verseLetterSpacing = ls;
  const fw = pickInt(p.get('fw'), 100, 900);
  if (fw !== undefined && (VERSE_FONT_WEIGHTS as ReadonlyArray<number>).includes(fw)) {
    out.verseFontWeight = fw as 400 | 500 | 600 | 700;
  }
  const fst = pickEnum(p.get('fst'), VERSE_FONT_STYLES);
  if (fst) out.verseFontStyle = fst;
  const ts = pickEnum(p.get('ts'), VERSE_SHADOWS);
  if (ts) out.verseTextShadow = ts;
  const tk = pickInt(p.get('tk'), 0, 3);
  if (tk !== undefined) out.verseTextStrokePx = tk;
  const tkc = p.get('tkc');
  if (tkc && HEX_RE.test(tkc)) out.verseTextStrokeColor = tkc;
  const accent = p.get('accent');
  if (accent && HEX_RE.test(accent)) out.accentColor = accent;

  // Toggles
  const basmala   = pickBool(p.get('basmala'));    if (basmala   !== undefined) out.basmala   = basmala;
  const surahInfo = pickBool(p.get('surahInfo'));  if (surahInfo !== undefined) out.surahInfo = surahInfo;
  const dividers  = pickBool(p.get('dividers'));   if (dividers  !== undefined) out.dividers  = dividers;
  const darkMode  = pickBool(p.get('dark'));       if (darkMode  !== undefined) out.darkMode  = darkMode;

  return out;
}
