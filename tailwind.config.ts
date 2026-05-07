import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
    './data/**/*.{ts,tsx}',
  ],
  // Safelist every font-* class. The JIT scanner usually catches them via
  // FONT_CLASS_BY_ID, but class names embedded in object-literal values can
  // be missed depending on the extractor's mood, and the symptom is silent
  // (the class is referenced but no CSS rule exists, so the var-driven
  // family doesn't apply). Listing them here is defensive belt-and-braces.
  safelist: [
    'font-amiri',
    'font-scheherazade',
    'font-noto-naskh',
    'font-lateef',
    'font-cairo',
    'font-aref',
    'font-reem-kufi',
    'font-tajawal',
    'font-markazi',
    'font-el-messiri',
    'font-mirza',
    'font-katibeh',
    'font-noto-kufi',
    'font-noto-nastaliq',
    'font-rakkas',
    'font-vazirmatn',
    'font-harmattan',
    'font-lalezar',
    'font-gulzar',
    'font-aref-ink',
    'font-ibm-plex',
    'font-reem-kufi-ink',
    // Frame-stroke arbitrary classes — JIT extraction can miss
    // `ring-[length:var(--…)]` tokens embedded in cn() calls.
    'ring-[length:var(--frame-stroke,2px)]',
    'ring-[length:var(--frame-stroke,1px)]',
    // Corner-offset arbitrary classes — used on every corner ornament so the
    // user's offset slider can pull them in or push them out.
    'top-[var(--corner-offset,-8px)]',
    'bottom-[var(--corner-offset,-8px)]',
    'left-[var(--corner-offset,-8px)]',
    'right-[var(--corner-offset,-8px)]',
  ],
  theme: {
    extend: {
      fontFamily: {
        // Wired through CSS variables set on <html> by next/font (see data/fonts.ts + app/layout.tsx).
        cairo:        ['var(--font-cairo)',         'system-ui', 'sans-serif'],
        amiri:        ['var(--font-amiri)',         'serif'],
        scheherazade: ['var(--font-scheherazade)',  'serif'],
        'noto-naskh': ['var(--font-noto-naskh)',    'serif'],
        lateef:       ['var(--font-lateef)',        'serif'],
        aref:         ['var(--font-aref-ruqaa)',    'serif'],
        // Phase C additions
        'reem-kufi':  ['var(--font-reem-kufi)',     'system-ui', 'sans-serif'],
        tajawal:      ['var(--font-tajawal)',       'system-ui', 'sans-serif'],
        markazi:      ['var(--font-markazi)',       'serif'],
        'el-messiri': ['var(--font-el-messiri)',    'serif'],
        mirza:        ['var(--font-mirza)',         'serif'],
        // Polish round 11 — extended catalog (Katibeh / Noto Kufi / Nastaliq /
        // Rakkas / Vazirmatn / Harmattan / Lalezar / Gulzar).
        katibeh:        ['var(--font-katibeh)',       'serif'],
        'noto-kufi':    ['var(--font-noto-kufi)',     'system-ui', 'sans-serif'],
        'noto-nastaliq':['var(--font-noto-nastaliq)', 'serif'],
        rakkas:         ['var(--font-rakkas)',        'serif'],
        vazirmatn:      ['var(--font-vazirmatn)',     'system-ui', 'sans-serif'],
        harmattan:      ['var(--font-harmattan)',     'serif'],
        lalezar:        ['var(--font-lalezar)',       'serif'],
        gulzar:         ['var(--font-gulzar)',        'serif'],
        // User-curated additions (Google Fonts copy-import)
        'aref-ink':     ['var(--font-aref-ruqaa-ink)', 'serif'],
        'ibm-plex':     ['var(--font-ibm-plex)',       'system-ui', 'sans-serif'],
        'reem-kufi-ink':['var(--font-reem-kufi-ink)',  'system-ui', 'sans-serif'],
      },
      colors: {
        // School palette (legacy index.html:11-16).
        tulip: {
          purple:   '#5c3b8b',
          blue:     '#2396d8',
          gold:     '#d4af37',
          'dark-gold': '#aa8c2c',
        },
      },
    },
  },
  plugins: [],
};

export default config;
