// Source: migration/data/font-stack.json. The 17-font legacy verse-body picker
// is curated to 5 Quran-safe fonts in the rebuild. Sans-serif fonts (Tajawal,
// Almarai, Changa, Kufam, Reem Kufi) are dropped from the verse-body picker —
// they break tashkeel positioning. They remain available for footer/UI text.

export type FontId =
  | 'amiri'
  | 'scheherazade'
  | 'noto-naskh'
  | 'lateef'
  | 'cairo'
  | 'aref-ruqaa'
  | 'reem-kufi'
  | 'tajawal'
  | 'markazi'
  | 'el-messiri'
  | 'mirza'
  | 'katibeh'
  | 'noto-kufi'
  | 'noto-nastaliq'
  | 'rakkas'
  | 'vazirmatn'
  | 'harmattan'
  | 'lalezar'
  | 'gulzar'
  | 'aref-ruqaa-ink'
  | 'ibm-plex'
  | 'reem-kufi-ink';

export type FontMeta = {
  id:        FontId;
  family:    string;
  cssVar:    string; // matches --font-* in tailwind.config.ts
  leading:   number; // legacy FONT_STACK leading value
  quranSafe: boolean;
  role:      'verse-body' | 'ui' | 'decorative';
};

export const FONT_STACK: ReadonlyArray<FontMeta> = [
  // Quran-safe Naskh / serif families — full tashkeel + waqf-mark coverage.
  { id: 'amiri',        family: 'Amiri',              cssVar: '--font-amiri',         leading: 2.20, quranSafe: true,  role: 'verse-body'  },
  { id: 'scheherazade', family: 'Scheherazade New',   cssVar: '--font-scheherazade',  leading: 2.45, quranSafe: true,  role: 'verse-body'  },
  { id: 'noto-naskh',   family: 'Noto Naskh Arabic',  cssVar: '--font-noto-naskh',    leading: 2.10, quranSafe: true,  role: 'verse-body'  },
  { id: 'lateef',       family: 'Lateef',             cssVar: '--font-lateef',        leading: 2.15, quranSafe: true,  role: 'verse-body'  },
  { id: 'markazi',      family: 'Markazi Text',       cssVar: '--font-markazi',       leading: 2.10, quranSafe: true,  role: 'verse-body'  },
  { id: 'mirza',        family: 'Mirza',              cssVar: '--font-mirza',         leading: 2.00, quranSafe: true,  role: 'verse-body'  },

  // Display / decorative — gorgeous for headings and gift cards but they
  // either lack full tashkeel positioning or distort waqf marks. Allowed
  // in the picker so designers can opt in for non-strictly-Quran content.
  { id: 'aref-ruqaa',   family: 'Aref Ruqaa',         cssVar: '--font-aref-ruqaa',    leading: 2.00, quranSafe: false, role: 'decorative'  },
  { id: 'el-messiri',   family: 'El Messiri',         cssVar: '--font-el-messiri',    leading: 1.90, quranSafe: false, role: 'decorative'  },
  { id: 'reem-kufi',    family: 'Reem Kufi',          cssVar: '--font-reem-kufi',     leading: 1.70, quranSafe: false, role: 'decorative'  },

  // UI / sans — clean for footers and badges. Not for verse text.
  { id: 'cairo',        family: 'Cairo',              cssVar: '--font-cairo',         leading: 1.60, quranSafe: false, role: 'ui'          },
  { id: 'tajawal',      family: 'Tajawal',            cssVar: '--font-tajawal',       leading: 1.65, quranSafe: false, role: 'ui'          },

  // Polish round 11 — extended catalog. Quran-safe Naskh / Nastaliq families
  // are the verse-body candidates; the rest sit in decorative / ui roles.
  { id: 'noto-nastaliq', family: 'Noto Nastaliq Urdu', cssVar: '--font-noto-nastaliq', leading: 2.60, quranSafe: true,  role: 'verse-body' },
  { id: 'harmattan',     family: 'Harmattan',          cssVar: '--font-harmattan',     leading: 2.10, quranSafe: true,  role: 'verse-body' },
  { id: 'gulzar',        family: 'Gulzar',             cssVar: '--font-gulzar',        leading: 2.30, quranSafe: true,  role: 'verse-body' },
  { id: 'katibeh',       family: 'Katibeh',            cssVar: '--font-katibeh',       leading: 2.00, quranSafe: false, role: 'decorative' },
  { id: 'rakkas',        family: 'Rakkas',             cssVar: '--font-rakkas',        leading: 2.00, quranSafe: false, role: 'decorative' },
  { id: 'lalezar',       family: 'Lalezar',            cssVar: '--font-lalezar',       leading: 1.80, quranSafe: false, role: 'decorative' },
  { id: 'noto-kufi',     family: 'Noto Kufi Arabic',   cssVar: '--font-noto-kufi',     leading: 1.70, quranSafe: false, role: 'ui'          },
  { id: 'vazirmatn',     family: 'Vazirmatn',          cssVar: '--font-vazirmatn',     leading: 1.60, quranSafe: false, role: 'ui'          },

  // User-curated additions.
  { id: 'aref-ruqaa-ink', family: 'Aref Ruqaa Ink',     cssVar: '--font-aref-ruqaa-ink', leading: 2.00, quranSafe: false, role: 'decorative' },
  { id: 'reem-kufi-ink',  family: 'Reem Kufi Ink',      cssVar: '--font-reem-kufi-ink',  leading: 1.70, quranSafe: false, role: 'decorative' },
  { id: 'ibm-plex',       family: 'IBM Plex Sans Arabic', cssVar: '--font-ibm-plex',     leading: 1.60, quranSafe: false, role: 'ui'         },
];

export const VERSE_BODY_FONTS = FONT_STACK.filter((f) => f.role === 'verse-body');

// $invariant: every verse-body font is quranSafe.
for (const f of VERSE_BODY_FONTS) {
  if (!f.quranSafe) throw new Error(`FONT_STACK: ${f.id} is verse-body but not quranSafe`);
}

// Required-for-capture set — see ARCHITECTURE.md §4.3 [A3 locked].
// `document.fonts.check('1em "<family>"', renderedText)` runs against this list
// before every capture; missing returns abort the capture (never warn).
export const REQUIRED_FAMILIES: ReadonlyArray<string> = FONT_STACK.map((f) => f.family);
