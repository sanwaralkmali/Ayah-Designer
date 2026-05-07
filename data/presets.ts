// Source: migration/data/presets.json (legacy verse.html:967-981).
// Note: presets that referenced legacy fonts now dropped from the verse-body picker
// (el-messiri, tajawal, reem-kufi, markazi-when-decorative) have their font field
// remapped to a Quran-safe equivalent — see preserve-fix-drop.md "preset font remap".

import type { FontId } from './font-stack';
import type { ThemeId } from './palettes';
import type { RatioId } from './backgrounds';
import type { CornerOrnamentId } from './backgrounds';
import type {
  PanelShapeId,
  VerseShadowId,
} from '@/lib/zustand/verse-store';

// FrameId re-exported as the verse-store alias so existing code that imports
// `FrameId` from this module keeps compiling; new presets should use
// PanelShapeId values from the 11-shape Phase-D catalog.
export type FrameId = PanelShapeId;

export type Preset = {
  id:     string;
  nameAr: string;
  nameEn: string;
  font:   FontId;
  bg:     string; // BackgroundId — not narrowed here so legacy bg refs survive
  theme:  ThemeId;
  frame:  PanelShapeId;
  ratio:  RatioId;
  corner: CornerOrnamentId;
  // Optional Phase-B / Phase-C extras. When present, the templates page
  // encodes them as additional URL params; when omitted, the design opens
  // with the corresponding VERSE_INITIAL default (no visual change vs.
  // pre-existing presets).
  verseTextShadow?: VerseShadowId;
  verseFontWeight?: 400 | 500 | 600 | 700;
  accentColor?:     string;            // hex without '#', or omit for theme default
  bgDim?:           number;            // 0..80 percent
};

// Font remap from legacy → curated stack:
//   el-messiri → amiri    (decorative serif → Quran-safe naskh)
//   tajawal    → cairo    (sans display → UI sans, allowed for footer-style cards)
//   reem-kufi  → amiri    (sans → Quran-safe; preset becomes a serif-on-dark variant)
//   markazi    → amiri    (alternate naskh → primary naskh)
export const PRESETS: ReadonlyArray<Preset> = [
  { id: 'heritage',            nameAr: 'المخطوط التراثي', nameEn: 'Heritage Manuscript', font: 'amiri',        bg: 'parchment',                    theme: 'gold',          frame: 'cartouche', ratio: 'portrait',  corner: 'classic' },
  { id: 'mosque-panel',        nameAr: 'لوحة المسجد',     nameEn: 'Mosque Panel',        font: 'scheherazade', bg: 'dark-navy',                    theme: 'white-gold',    frame: 'tablet',  ratio: 'landscape', corner: 'islamic-star' },
  { id: 'minimal-gold',        nameAr: 'ذهب مينيمال',     nameEn: 'Minimal Gold',        font: 'lateef',       bg: 'none',                         theme: 'gold',          frame: 'none',       ratio: 'square',    corner: 'none' },
  { id: 'night-mihrab',        nameAr: 'محراب الليل',     nameEn: 'Night Mihrab',        font: 'amiri',        bg: 'background-1',                 theme: 'white',         frame: 'cartouche', ratio: 'portrait',  corner: 'classic' },
  { id: 'ottoman-tughra',      nameAr: 'طغراء عثمانية',   nameEn: 'Ottoman Tughra',      font: 'aref-ruqaa',   bg: 'cream',                        theme: 'brown',         frame: 'cartouche', ratio: 'portrait',  corner: 'rub-el-hizb' },
  { id: 'modern-card',         nameAr: 'بطاقة حديثة',     nameEn: 'Modern Card',         font: 'noto-naskh',   bg: 'dark-solid',                   theme: 'white-minimal', frame: 'none',       ratio: 'square',    corner: 'none' },
  { id: 'emerald-nights',      nameAr: 'أمسيات زمرّدية',  nameEn: 'Emerald Nights',      font: 'amiri',        bg: 'background-3',                 theme: 'emerald',       frame: 'cartouche', ratio: 'portrait',  corner: 'rub-el-hizb' },
  { id: 'desert-sand',         nameAr: 'رمال الصحراء',    nameEn: 'Desert Sand',         font: 'lateef',       bg: 'parchment',                    theme: 'sand',          frame: 'cartouche', ratio: 'portrait',  corner: 'ornament' },
  { id: 'azure-mosque',        nameAr: 'مسجد سماوي',      nameEn: 'Azure Mosque',        font: 'scheherazade', bg: 'dark-navy',                    theme: 'turquoise',     frame: 'tablet',  ratio: 'landscape', corner: 'islamic-star' },
  { id: 'ramadan-night',       nameAr: 'قنديل رمضان',     nameEn: 'Ramadan Lantern',     font: 'amiri',        bg: 'background-4',                 theme: 'midnight',      frame: 'cartouche', ratio: 'portrait',  corner: 'mihrab' },
  { id: 'persian-rose',        nameAr: 'وردة فارسية',     nameEn: 'Persian Rose',        font: 'amiri',        bg: 'cream',                        theme: 'rose-gold',     frame: 'cartouche', ratio: 'portrait',  corner: 'rosette' },
  { id: 'kufic-modern',        nameAr: 'كوفي حديث',       nameEn: 'Kufic Modern',        font: 'amiri',        bg: 'dark-solid',                   theme: 'forest',        frame: 'none',       ratio: 'instagram', corner: 'none' },
  { id: 'burgundy-manuscript', nameAr: 'مخطوط نبيذي',     nameEn: 'Burgundy Manuscript', font: 'amiri',        bg: 'parchment',                    theme: 'burgundy',      frame: 'cartouche', ratio: 'portrait',  corner: 'colored-star' },
  { id: 'story-poster',        nameAr: 'ستوري شاعري',     nameEn: 'Story Poster',        font: 'cairo',        bg: 'background-2',                 theme: 'white-gold',    frame: 'none',       ratio: 'story',     corner: 'none' },

  // ─── Phase D / E showcase — graduation-gift designs ────────────────────
  // Each preset highlights one of the new panel silhouettes plus a Phase-C
  // typography effect, so /templates demonstrates the full toolset on first
  // open. All in print-ratio so they're framable as-is.
  {
    id: 'graduation-mihrab',     nameAr: 'محراب التخرّج',     nameEn: 'Graduation Mihrab',
    font: 'markazi',  bg: 'cream',          theme: 'emerald',
    frame: 'mihrab',  ratio: 'portrait',  corner: 'classic',
    verseTextShadow: 'gold-foil', verseFontWeight: 600,
  },
  {
    id: 'rose-quatrefoil',       nameAr: 'وردة الخريج',       nameEn: 'Rose Quatrefoil',
    font: 'mirza',    bg: 'parchment',      theme: 'rose-gold',
    frame: 'quatrefoil', ratio: 'square',  corner: 'rosette',
    verseTextShadow: 'soft', verseFontWeight: 500,
  },
  {
    id: 'starburst-medallion',   nameAr: 'ميدالية إشعاعية',  nameEn: 'Starburst Medallion',
    font: 'aref-ruqaa', bg: 'dark-solid',   theme: 'gold',
    frame: 'starburst', ratio: 'instagram', corner: 'none',
    verseTextShadow: 'gold-foil', verseFontWeight: 700,
  },
  {
    id: 'cathedral-trefoil',     nameAr: 'عقود الكاتدرائية',  nameEn: 'Cathedral Trefoil',
    font: 'el-messiri', bg: 'cream',        theme: 'crimson',
    frame: 'trefoil',  ratio: 'portrait',   corner: 'ornament',
    verseTextShadow: 'soft', verseFontWeight: 600,
    accentColor: '991b1b',
  },
  {
    id: 'desert-wave',           nameAr: 'موجة الصحراء',      nameEn: 'Desert Wave',
    font: 'lateef',    bg: 'parchment',     theme: 'sand',
    frame: 'wave',     ratio: 'landscape',  corner: 'none',
    verseTextShadow: 'crisp', verseFontWeight: 500,
  },
  {
    id: 'twin-arches',           nameAr: 'محرابا الفجر',      nameEn: 'Dawn Twin Arches',
    font: 'amiri',     bg: 'background-1',  theme: 'white-gold',
    frame: 'double-arched', ratio: 'portrait', corner: 'rub-el-hizb',
    verseTextShadow: 'crisp', verseFontWeight: 700,
    bgDim: 30,
  },
  {
    id: 'octagonal-emerald',     nameAr: 'مثمّن الزمرّد',      nameEn: 'Emerald Octagon',
    font: 'scheherazade', bg: 'dark-navy',  theme: 'emerald',
    frame: 'octagonal', ratio: 'a3-portrait', corner: 'islamic-star',
    verseTextShadow: 'soft', verseFontWeight: 500,
  },
  {
    id: 'pillow-burgundy',       nameAr: 'وسادة نبيذية',       nameEn: 'Burgundy Pillow',
    font: 'noto-naskh', bg: 'parchment',    theme: 'burgundy',
    frame: 'scalloped', ratio: 'portrait',  corner: 'colored-star',
    verseTextShadow: 'soft', verseFontWeight: 600,
    accentColor: 'b8860b',
  },
];

// $invariant: preset ids unique.
const _ids = PRESETS.map((p) => p.id);
if (new Set(_ids).size !== _ids.length) {
  throw new Error(`PRESETS contains duplicate ids: ${_ids.join(', ')}`);
}
