// Source: migration/data/backgrounds.json. The forcesDarkMode legacy heuristic
// has been DROPPED — references show light panels with colored text on photo
// backgrounds, the inverse of the legacy auto-derive (see palettes.json $darkModeNote).
// Dark mode is a per-design boolean toggle in VerseState, not a per-background default.

export type RatioId =
  | 'portrait' | 'landscape' | 'square'
  | 'a3-portrait' | 'a3-landscape' | 'a5-portrait'
  | 'instagram' | 'story' | 'twitter';

export type Ratio = {
  id:     RatioId;
  nameAr: string;
  kind:   'print' | 'social';
} & (
  | { wMm: number; hMm: number; wPx?: never; hPx?: never }
  | { wPx: number; hPx: number; wMm?: never; hMm?: never }
);

export const RATIOS: ReadonlyArray<Ratio> = [
  { id: 'portrait',     nameAr: 'طولي A4',         kind: 'print',  wMm: 210,  hMm: 297  },
  { id: 'landscape',    nameAr: 'عرضي A4',         kind: 'print',  wMm: 297,  hMm: 210  },
  { id: 'square',       nameAr: 'مربّع A4',        kind: 'print',  wMm: 210,  hMm: 210  },
  { id: 'a3-portrait',  nameAr: 'بوستر طولي A3',   kind: 'print',  wMm: 297,  hMm: 420  },
  { id: 'a3-landscape', nameAr: 'بوستر عرضي A3',   kind: 'print',  wMm: 420,  hMm: 297  },
  { id: 'a5-portrait',  nameAr: 'صغير A5',          kind: 'print',  wMm: 148,  hMm: 210  },
  { id: 'instagram',    nameAr: 'إنستجرام (1:1)',   kind: 'social', wPx: 1080, hPx: 1080 },
  { id: 'story',        nameAr: 'ستوري (9:16)',     kind: 'social', wPx: 1080, hPx: 1920 },
  { id: 'twitter',      nameAr: 'تويتر / X (3:1)',  kind: 'social', wPx: 1500, hPx: 500  },
];

export type PaletteHints = {
  textColor:      string;
  panelBg:        string;
  panelOpacity:   number;
  panelInsetMm:   number;
  panelPaddingMm: number;
};

export type SolidBackground = {
  kind:           'solid' | 'pattern';
  id:             string;
  nameAr:         string;
  color?:         string;
  radialGradients?: ReadonlyArray<string>;
  note?:          string;
};

export const SOLID_BACKGROUNDS: ReadonlyArray<SolidBackground> = [
  { kind: 'pattern', id: 'none',       nameAr: 'بدون خلفية (كلاسيكي)', note: 'SVG diamond+circle pattern' },
  { kind: 'solid',   id: 'parchment',  nameAr: 'ورق قديم',              color: '#f4e4bc',
    radialGradients: ['top-left rgba(255,255,255,0.35)', 'bottom-right rgba(160,120,60,0.18)'] },
  { kind: 'solid',   id: 'cream',      nameAr: 'كريمي',                 color: '#faf3e0' },
  { kind: 'solid',   id: 'dark-navy',  nameAr: 'كحلي داكن',             color: '#0d1b2a' },
  { kind: 'solid',   id: 'dark-solid', nameAr: 'أسود صافي',             color: '#1a1a1a' },
];

export type PhotoBackground = {
  kind:         'photo';
  id:           string;
  src:          string;
  nameAr:       string;
  nameEn:       string;
  paletteHints: PaletteHints;
};

export const PHOTO_BACKGROUNDS: ReadonlyArray<PhotoBackground> = [
  {
    kind: 'photo', id: 'background-1',
    src: 'backgrounds/background-1.jpg',
    nameAr: 'سماء وهلال', nameEn: 'Sky and crescent',
    paletteHints: { textColor: '#ffffff', panelBg: '#ffffff', panelOpacity: 0.92, panelInsetMm: 18, panelPaddingMm: 14 },
  },
  {
    kind: 'photo', id: 'background-2',
    src: 'backgrounds/background-2.jpg',
    nameAr: 'درب التبانة', nameEn: 'Milky Way',
    paletteHints: { textColor: '#ffffff', panelBg: '#ffffff', panelOpacity: 0.92, panelInsetMm: 18, panelPaddingMm: 14 },
  },
  {
    kind: 'photo', id: 'background-3',
    src: 'backgrounds/background-3.jpg',
    nameAr: 'ليل وأشجار', nameEn: 'Night and trees',
    paletteHints: { textColor: '#1f6b34', panelBg: '#ffffff', panelOpacity: 1.0,  panelInsetMm: 18, panelPaddingMm: 14 },
  },
  {
    kind: 'photo', id: 'background-4',
    src: 'backgrounds/background-4.jpg',
    nameAr: 'نجوم وجبال', nameEn: 'Stars and mountains',
    paletteHints: { textColor: '#ffffff', panelBg: '#ffffff', panelOpacity: 0.92, panelInsetMm: 18, panelPaddingMm: 14 },
  },
  {
    kind: 'photo', id: 'background-5',
    src: 'backgrounds/background-5.jpg',
    nameAr: 'جبل وغابة', nameEn: 'Mountain and forest',
    paletteHints: { textColor: '#1f6b34', panelBg: '#ffffff', panelOpacity: 1.0,  panelInsetMm: 18, panelPaddingMm: 14 },
  },
  // Reference-tuned (sourced for lamar/layal/shatha visual-regression baselines).
  {
    kind: 'photo', id: 'forest',
    src: 'backgrounds/forest.jpg',
    nameAr: 'غابة (لمار)', nameEn: 'Forest (lamar baseline)',
    paletteHints: { textColor: '#1f6b34', panelBg: '#ffffff', panelOpacity: 1.0, panelInsetMm: 22, panelPaddingMm: 16 },
  },
  {
    kind: 'photo', id: 'ocean',
    src: 'backgrounds/ocean.jpg',
    nameAr: 'محيط (ليال)', nameEn: 'Ocean (layal baseline)',
    paletteHints: { textColor: '#1a2d6b', panelBg: '#ffffff', panelOpacity: 1.0, panelInsetMm: 22, panelPaddingMm: 16 },
  },
  {
    kind: 'photo', id: 'ornament-burgundy',
    src: 'backgrounds/ornament-burgundy.jpg',
    nameAr: 'زخرفة نبيذي (شذى)', nameEn: 'Burgundy ornament (shatha baseline)',
    paletteHints: { textColor: '#7a1f1f', panelBg: '#ffffff', panelOpacity: 1.0, panelInsetMm: 22, panelPaddingMm: 16 },
  },
];

export type CornerOrnamentId =
  | 'classic' | 'ornament' | 'colored-star' | 'outline-star'
  | 'rosette' | 'gold-star' | 'islamic-star' | 'bismillah'
  | 'rub-el-hizb' | 'mihrab' | 'none';

export type CornerOrnament = {
  id:     CornerOrnamentId;
  nameAr: string;
  src:    string | null;
};

export const CORNER_ORNAMENTS: ReadonlyArray<CornerOrnament> = [
  { id: 'classic',      nameAr: 'كلاسيكي (افتراضي)', src: null /* hard-coded SVG L-shape */ },
  { id: 'ornament',     nameAr: 'زخرفة',              src: 'icons/ornament.png' },
  { id: 'colored-star', nameAr: 'نجمة ملوّنة',        src: 'icons/colored-pattern.png' },
  { id: 'outline-star', nameAr: 'نجمة مفرغة',         src: 'icons/outline-pattern.png' },
  { id: 'rosette',      nameAr: 'وردة هندسية',        src: 'icons/pattern-3.png' },
  { id: 'gold-star',    nameAr: 'نجمة ذهبية',         src: 'icons/pattern-4.png' },
  { id: 'islamic-star', nameAr: 'نجمة إسلامية',       src: 'icons/islamic-pattern.png' },
  { id: 'bismillah',    nameAr: 'بسملة',              src: 'icons/bismillah.png' },
  { id: 'rub-el-hizb',  nameAr: 'ربع الحزب',          src: 'icons/rub-el-hizb.png' },
  { id: 'mihrab',       nameAr: 'محراب',              src: 'icons/pattern-5.png' },
  { id: 'none',         nameAr: 'بدون',                src: null },
];

// Cert-only assets registry (for the build-time fs.access check).
export type CertAsset = { id: string; src: string };

export const CERT_ASSETS: ReadonlyArray<CertAsset> = [
  { id: 'tulip',           src: 'tulip.png' },
  { id: 'quran-icon',      src: 'icons/quran.png' },
  { id: 'colored-pattern', src: 'icons/colored-pattern.png' },
  { id: 'ornament',        src: 'icons/ornament.png' },
];

export type BackgroundId = SolidBackground['id'] | PhotoBackground['id'];

// All catalogued asset srcs — consumed by tooling/check-assets.mjs at build time.
export const ALL_CATALOGUED_ASSETS: ReadonlyArray<string> = [
  ...PHOTO_BACKGROUNDS.map((b) => b.src),
  ...CORNER_ORNAMENTS.flatMap((c) => (c.src ? [c.src] : [])),
  ...CERT_ASSETS.map((a) => a.src),
];
