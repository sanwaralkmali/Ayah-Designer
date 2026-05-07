// next/font/google bindings — fonts are bundled at build time, no runtime fetch.
// Each export carries a `.variable` className that injects --font-<name> into the
// element it's applied to (see app/layout.tsx).
//
// IMPORTANT: next/font/google's options must be statically analysable — every
// argument must be a literal expression. Spreads, computed keys, or imported
// constants used inside the call will fail with "Unexpected spread / dynamic".
// That's why each `subsets` array is repeated literally instead of pulled from
// a shared constant.
//
// Note on Amiri Quran: the Quran-specific Amiri cut is not always available in
// next/font/google's Amiri entry; we use the standard Amiri family (with the
// Quran-aware tashkeel that Amiri ships natively). If a future verse fails the
// long-tashkeel gate (ARCHITECTURE.md §4.3), the fallback is to self-host the
// Amiri Quran TTF locally.

import {
  Cairo,
  Amiri,
  Scheherazade_New,
  Noto_Naskh_Arabic,
  Lateef,
  Aref_Ruqaa,
  Reem_Kufi,
  Tajawal,
  Markazi_Text,
  El_Messiri,
  Mirza,
  Katibeh,
  Noto_Kufi_Arabic,
  Noto_Nastaliq_Urdu,
  Rakkas,
  Vazirmatn,
  Harmattan,
  Lalezar,
  Gulzar,
  Aref_Ruqaa_Ink,
  IBM_Plex_Sans_Arabic,
  Reem_Kufi_Ink,
} from 'next/font/google';

export const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight:  ['400', '600', '800'],
  display: 'swap',
  variable: '--font-cairo',
});

export const amiri = Amiri({
  subsets: ['arabic'],
  weight:  ['400', '700'],
  style:   ['normal', 'italic'],
  display: 'swap',
  variable: '--font-amiri',
});

export const scheherazade = Scheherazade_New({
  subsets: ['arabic'],
  weight:  ['400', '700'],
  display: 'swap',
  variable: '--font-scheherazade',
});

export const notoNaskh = Noto_Naskh_Arabic({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-noto-naskh',
});

export const lateef = Lateef({
  subsets: ['arabic'],
  weight:  ['400', '700'],
  display: 'swap',
  variable: '--font-lateef',
});

export const arefRuqaa = Aref_Ruqaa({
  subsets: ['arabic'],
  weight:  ['400', '700'],
  display: 'swap',
  variable: '--font-aref-ruqaa',
});

// Phase C — additional Arabic faces. Sans-serif faces (Reem Kufi, Tajawal)
// distort tashkeel positioning for Quran text, but they're still useful for
// modern decorative panels and UI accents — see FONT_STACK roles.
export const reemKufi = Reem_Kufi({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-reem-kufi',
});

export const tajawal = Tajawal({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-tajawal',
});

export const markaziText = Markazi_Text({
  subsets: ['arabic'],
  weight:  ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-markazi',
});

export const elMessiri = El_Messiri({
  subsets: ['arabic'],
  weight:  ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-el-messiri',
});

export const mirza = Mirza({
  subsets: ['arabic'],
  weight:  ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-mirza',
});

// Polish round 11 — additional Arabic faces requested by the user.
// Style notes for designers (the picker UI doesn't carry these, but the
// FONT_STACK metadata flags quranSafe + role per family):
//   • Katibeh                — Persian display; single-weight, ornamental.
//   • Noto Kufi Arabic       — modern Kufic; clean for headings + UI accents.
//   • Noto Nastaliq Urdu     — Indopak/Persian Nastaliq; quran-safe in the
//     Indopak tradition. Closest google-fonts equivalent of Pak Nastaleeq.
//   • Rakkas                 — Persian Naskh display; Diwani-adjacent
//     stylistic feel (Google Fonts has no true Diwani family).
//   • Vazirmatn              — modern Persian sans; multi-weight, versatile.
//   • Harmattan              — clean Naskh, very readable for verse body.
//   • Lalezar                — Persian display; single-weight, decorative.
//   • Gulzar                 — Indo-Persian Naskh, distinctive serif feel.
export const katibeh = Katibeh({
  subsets: ['arabic'],
  weight:  ['400'],
  display: 'swap',
  variable: '--font-katibeh',
});

export const notoKufi = Noto_Kufi_Arabic({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-noto-kufi',
});

export const notoNastaliq = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-noto-nastaliq',
});

export const rakkas = Rakkas({
  subsets: ['arabic'],
  weight:  ['400'],
  display: 'swap',
  variable: '--font-rakkas',
});

export const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-vazirmatn',
});

export const harmattan = Harmattan({
  subsets: ['arabic'],
  // Harmattan ships only Regular + Bold on Google Fonts — requesting 500
  // throws at next/font compile time and breaks the whole font pipeline.
  weight:  ['400', '700'],
  display: 'swap',
  variable: '--font-harmattan',
});

export const lalezar = Lalezar({
  subsets: ['arabic'],
  weight:  ['400'],
  display: 'swap',
  variable: '--font-lalezar',
});

export const gulzar = Gulzar({
  subsets: ['arabic'],
  weight:  ['400'],
  display: 'swap',
  variable: '--font-gulzar',
});

// User-curated additions (Google Fonts copy-import).
//   • Aref Ruqaa Ink      — ink-style sibling of Aref Ruqaa; bolder ornamental
//                           strokes. 400 + 700 only on Google Fonts.
//   • IBM Plex Sans Arabic — modern multi-weight sans; pin to a focused
//                           subset (400 / 500 / 700) so the bundle stays small.
//   • Reem Kufi Ink       — ink variant of Reem Kufi (Kufic display); 400 only.
export const arefRuqaaInk = Aref_Ruqaa_Ink({
  subsets: ['arabic'],
  weight:  ['400', '700'],
  display: 'swap',
  variable: '--font-aref-ruqaa-ink',
});

export const ibmPlex = IBM_Plex_Sans_Arabic({
  subsets: ['arabic'],
  weight:  ['400', '500', '700'],
  display: 'swap',
  variable: '--font-ibm-plex',
});

export const reemKufiInk = Reem_Kufi_Ink({
  subsets: ['arabic'],
  weight:  ['400'],
  display: 'swap',
  variable: '--font-reem-kufi-ink',
});
