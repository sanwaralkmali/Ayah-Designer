// Source: migration/data/palettes.json (legacy verse.html:336-353).
// Selected by data-theme="..." on the designer canvas root (legacy verse.html:751).
// Switching theme retints the entire card via CSS-var override; no re-render needed.

export type ThemeId =
  | 'green' | 'blue' | 'purple' | 'teal' | 'gold' | 'white-gold'
  | 'white' | 'brown' | 'white-minimal' | 'emerald' | 'turquoise'
  | 'crimson' | 'midnight' | 'rose-gold' | 'forest' | 'sand' | 'burgundy';

export type Palette = {
  id:           ThemeId;
  nameAr:       string;
  primary:      string;
  primaryLight: string;
  accent:       string;
};

export const PALETTES: ReadonlyArray<Palette> = [
  { id: 'green',         nameAr: 'أخضر (كلاسيكي)', primary: '#1a6b3c', primaryLight: '#2a9d5c', accent: '#d4af37' },
  { id: 'blue',          nameAr: 'أزرق',           primary: '#1a5276', primaryLight: '#2980b9', accent: '#d4af37' },
  { id: 'purple',        nameAr: 'بنفسجي',         primary: '#5c3b8b', primaryLight: '#7d5cb8', accent: '#d4af37' },
  { id: 'teal',          nameAr: 'أخضر مائي',      primary: '#0e6655', primaryLight: '#16a085', accent: '#d4af37' },
  { id: 'gold',          nameAr: 'ذهبي',           primary: '#8b6914', primaryLight: '#b08a1a', accent: '#d4af37' },
  { id: 'white-gold',    nameAr: 'أبيض وذهبي',    primary: '#ffffff', primaryLight: '#f0f0f0', accent: '#d4af37' },
  { id: 'white',         nameAr: 'أبيض دافئ',     primary: '#ffffff', primaryLight: '#f0f0f0', accent: '#e8d07a' },
  { id: 'brown',         nameAr: 'بُنّي',          primary: '#6b4423', primaryLight: '#8b5e3c', accent: '#b8864d' },
  { id: 'white-minimal', nameAr: 'أبيض مينيمال',  primary: '#ffffff', primaryLight: '#e5e5e5', accent: '#9aa0a6' },
  { id: 'emerald',       nameAr: 'زمرّدي',         primary: '#047857', primaryLight: '#059669', accent: '#d4af37' },
  { id: 'turquoise',     nameAr: 'فيروزي',         primary: '#0891b2', primaryLight: '#06b6d4', accent: '#f59e0b' },
  { id: 'crimson',       nameAr: 'قرمزي',          primary: '#991b1b', primaryLight: '#b91c1c', accent: '#d4af37' },
  { id: 'midnight',      nameAr: 'ليلي عميق',      primary: '#1e1b4b', primaryLight: '#3730a3', accent: '#fbbf24' },
  { id: 'rose-gold',     nameAr: 'ذهبي وردي',      primary: '#9d174d', primaryLight: '#be185d', accent: '#f4a38c' },
  { id: 'forest',        nameAr: 'غابة داكنة',     primary: '#14532d', primaryLight: '#15803d', accent: '#b8860b' },
  { id: 'sand',          nameAr: 'رمال الصحراء',   primary: '#92400e', primaryLight: '#b45309', accent: '#d4af37' },
  { id: 'burgundy',      nameAr: 'نبيذي',          primary: '#7f1d1d', primaryLight: '#991b1b', accent: '#d4af37' },
];

export const TULIP_COLORS = {
  purple:   '#5c3b8b',
  blue:     '#2396d8',
  gold:     '#d4af37',
  darkGold: '#aa8c2c',
} as const;

// $invariant runtime check: every PALETTES.id is a unique ThemeId.
const _ids = PALETTES.map((p) => p.id);
if (new Set(_ids).size !== _ids.length) {
  throw new Error(`PALETTES contains duplicate ids: ${_ids.join(', ')}`);
}
