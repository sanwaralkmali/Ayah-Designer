// Verse-marker handling — paste-detect path only.
// Source: legacy verse.html:1178-1208 (preserved per R6).
//
// R8 note: the `\s+` collapse in extractAyahMarkers is on the PASTE-INPUT path,
// NOT the render path. The cleaned text goes back into a textarea where the
// user can verify it; the displayed verse text in <VerseContents> is sourced
// from the corpus (data/quran-tanzil-uthmani.json), never from this function.

import { arDigitsToEn, enDigitsToAr } from './arabic-digits';

/**
 * Matches ayah markers `﴾N﴿` or `﴿N﴾` (both bracket orderings) with either
 * Arabic-Indic (٠-٩) or ASCII (0-9) digits inside. Capture group 1 = digits.
 *
 * U+FD3E = ﴾ (ORNATE LEFT PARENTHESIS)
 * U+FD3F = ﴿ (ORNATE RIGHT PARENTHESIS)
 */
export const AYAH_MARKER_RE = /[﴾﴿]\s*([\d٠-٩]+)\s*[﴾﴿]/g;

/**
 * Pulls every ayah-marker number out of pasted text. Returns the numbers
 * (parsed as integers) plus the cleaned text with markers replaced by single
 * spaces and runs of whitespace collapsed.
 *
 * Used ONLY in the textarea paste handler (legacy `handleVersePaste`). Render-
 * path verse text comes from the corpus, never from this function's output.
 */
export function extractAyahMarkers(text: string): { cleaned: string; numbers: number[] } {
  const numbers: number[] = [];
  const cleaned = (text || '')
    .replace(AYAH_MARKER_RE, (_full, digits: string) => {
      numbers.push(parseInt(arDigitsToEn(digits), 10));
      return ' ';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { cleaned, numbers };
}

/**
 * Pretty-print an ayah-number list:
 *   [5]          → '٥'
 *   [1, 2, 3, 4] → '١ - ٤'
 *   [1, 3, 7]    → '١، ٣، ٧'
 */
export function buildVerseRangeString(nums: ReadonlyArray<number>): string {
  if (nums.length === 0) return '';
  if (nums.length === 1) return enDigitsToAr(nums[0]!);
  const sorted = [...nums].sort((a, b) => a - b);
  const isConsecutive = sorted.every((n, i) => i === 0 || n === sorted[i - 1]! + 1);
  if (isConsecutive) {
    return `${enDigitsToAr(sorted[0]!)} - ${enDigitsToAr(sorted[sorted.length - 1]!)}`;
  }
  return sorted.map((n) => enDigitsToAr(n)).join('، ');
}
