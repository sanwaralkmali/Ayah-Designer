// Glyph allow-list — single source of truth for codepoints present in the
// Tanzil corpus but commonly stripped by Arabic webfont subsets.
// See ARCHITECTURE.md §7 + R12 invariant.
//
// Allowed to differ between corpus text and rendered text;
// NOT allowed to differ between corpus text and the regression baseline.
//
// Add entries here as Phase-4 long-tashkeel testing surfaces new ones.
// NEVER inline these codepoints in callsites — the set is the contract.
// ESLint rule `no-inline-tanzil-codepoints` (Phase 5) enforces this.

export const TANZIL_ONLY_GLYPHS: ReadonlySet<number> = new Set<number>([
  0x0653,  // ARABIC MADDAH ABOVE (combining; the wave on `آ` etc.)
  0x0670,  // ARABIC LETTER SUPERSCRIPT ALEF (dagger alif)
  0x06D6,  // ARABIC SMALL HIGH LIGATURE SAD WITH LAM WITH ALEF MAKSURA (waqf)
  0x06D7,  // ARABIC SMALL HIGH LIGATURE QAF WITH LAM WITH ALEF MAKSURA (waqf)
  0x06D8,  // ARABIC SMALL HIGH MEEM INITIAL FORM (waqf)
  // Note on U+0671 (ARABIC LETTER ALEF WASLA): NOT included. It's a distinct
  // letter form, not a combining mark — stripping would change the spelling.
  // Webfonts supporting Arabic must support U+0671; if any don't, that's a
  // font selection bug, not an allow-list expansion.
]);

/**
 * Strip every codepoint in TANZIL_ONLY_GLYPHS from `s`. Used in:
 *   - R12 reference DOM-vs-imageText comparator (rendered text vs corpus text)
 *   - searchVerses query normalization (search input vs corpus content)
 *   - bulk-export manifest validator
 *
 * Iterates by codepoint (`for…of`) so surrogate pairs are not split.
 */
export function stripTanzilOnlyGlyphs(s: string): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (!TANZIL_ONLY_GLYPHS.has(cp)) out += ch;
  }
  return out;
}

export function isTanzilOnlyGlyph(cp: number): boolean {
  return TANZIL_ONLY_GLYPHS.has(cp);
}
