/**
 * Quran corpus access — Tanzil Quran-Uthmani (Hafs).
 *
 * @server-only — this module reads the corpus from disk via node:fs.
 * Importing it from a Client Component fails at build with "Module not found:
 * Can't resolve 'fs'". That's the practical guard; the doctag is documentation.
 *
 * The R5 invariant — verse text comes from the corpus, NEVER hand-typed —
 * is enforced by routing every render-path read through these three exports.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { stripTanzilOnlyGlyphs } from './glyph-allowlist';

type Corpus = Record<string, Record<string, string>>;

let _corpus: Corpus | null = null;

function loadCorpus(): Corpus {
  if (_corpus) return _corpus;
  const path = join(process.cwd(), 'data', 'quran-tanzil-uthmani.json');
  const raw = readFileSync(path, 'utf8');
  _corpus = JSON.parse(raw) as Corpus;
  return _corpus;
}

/** `getVerse(20, 46)` → `'قَالَ لَا تَخَافَا ۖ إِنَّنِي مَعَكُمَا ...'` or `null` if out of range. */
export function getVerse(surah: number, ayah: number): string | null {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return null;
  if (!Number.isInteger(ayah) || ayah < 1) return null;
  const c = loadCorpus();
  return c[String(surah)]?.[String(ayah)] ?? null;
}

/**
 * Inclusive range. `getRange(1, 1, 4)` returns the first four ayahs of Al-Fatiha.
 * Out-of-range ayahs are silently skipped (caller is expected to validate first
 * via the surah's ayah count from data/surahs.ts).
 */
export function getRange(surah: number, from: number, to: number): string[] {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114) return [];
  if (!Number.isInteger(from) || !Number.isInteger(to)) return [];
  if (to < from) return [];
  const c = loadCorpus();
  const sk = String(surah);
  const result: string[] = [];
  for (let i = from; i <= to; i++) {
    const v = c[sk]?.[String(i)];
    if (typeof v === 'string') result.push(v);
  }
  return result;
}

export type VerseHit = { surah: number; ayah: number; text: string };

/**
 * Substring search across the entire corpus. Normalizes query and corpus
 * text via stripTanzilOnlyGlyphs (R12) so a query missing a dagger-alif
 * still matches the verse — but the RETURNED `text` is the original corpus
 * string with all marks intact. Search is for finding, never for displaying.
 *
 * Capped at 50 results to bound work; query an empty string returns [].
 * Linear scan over 6,236 verses; ~5–15ms in Node, fine for v1.
 */
export function searchVerses(query: string): VerseHit[] {
  const normalized = stripTanzilOnlyGlyphs(query.trim());
  if (!normalized) return [];
  const c = loadCorpus();
  const out: VerseHit[] = [];
  for (const [sk, ayahs] of Object.entries(c)) {
    for (const [ak, text] of Object.entries(ayahs)) {
      if (stripTanzilOnlyGlyphs(text).includes(normalized)) {
        out.push({ surah: Number(sk), ayah: Number(ak), text });
        if (out.length >= 50) return out;
      }
    }
  }
  return out;
}
