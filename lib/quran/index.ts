// Barrel export for lib/quran. NOTE: corpus.ts is server-only — importing
// this barrel from a Client Component will fail at build with "Module not
// found: Can't resolve 'fs'". Client code that needs verse text should call
// the corpus from a Server Component / Route Handler and receive the text
// as a prop or fetch response.

export { getVerse, getRange, searchVerses, type VerseHit } from './corpus';
export {
  TANZIL_ONLY_GLYPHS,
  stripTanzilOnlyGlyphs,
  isTanzilOnlyGlyph,
} from './glyph-allowlist';
