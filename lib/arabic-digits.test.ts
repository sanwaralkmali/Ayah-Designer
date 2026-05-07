// R7-invariant tests — the digit-conversion helpers are the *only* place that
// crosses the Arabic-Indic ↔ ASCII line. A regression here silently breaks
// every paste handler, every URL parser that consumes ayah numbers, every
// label that renders surah/verse counts. Lock down the round-trip + the
// pass-through cases.

import { describe, it, expect } from 'vitest';
import { arDigitsToEn, enDigitsToAr, ANY_DIGIT_RE } from './arabic-digits';

describe('arDigitsToEn', () => {
  it('converts every Arabic-Indic digit ٠..٩ to ASCII 0..9', () => {
    expect(arDigitsToEn('٠١٢٣٤٥٦٧٨٩')).toBe('0123456789');
  });

  it('passes ASCII through untouched', () => {
    expect(arDigitsToEn('hello 42 world')).toBe('hello 42 world');
  });

  it('passes Arabic letters through untouched', () => {
    expect(arDigitsToEn('سورة ١')).toBe('سورة 1');
  });

  it('handles empty input', () => {
    expect(arDigitsToEn('')).toBe('');
  });

  it('handles mixed digit families in one string', () => {
    expect(arDigitsToEn('Q ١٠ : ٨٩')).toBe('Q 10 : 89');
  });
});

describe('enDigitsToAr', () => {
  it('converts every ASCII digit 0..9 to Arabic-Indic ٠..٩', () => {
    expect(enDigitsToAr('0123456789')).toBe('٠١٢٣٤٥٦٧٨٩');
  });

  it('accepts a number as input', () => {
    expect(enDigitsToAr(42)).toBe('٤٢');
    expect(enDigitsToAr(0)).toBe('٠');
  });

  it('passes Arabic letters through untouched', () => {
    expect(enDigitsToAr('سورة 1')).toBe('سورة ١');
  });

  it('handles empty input', () => {
    expect(enDigitsToAr('')).toBe('');
  });
});

describe('arDigitsToEn ∘ enDigitsToAr', () => {
  it('round-trips every digit 0..9 (idempotent within ASCII)', () => {
    for (let n = 0; n <= 9999; n += 137) {
      const ar = enDigitsToAr(n);
      const en = arDigitsToEn(ar);
      expect(parseInt(en, 10)).toBe(n);
    }
  });
});

describe('ANY_DIGIT_RE', () => {
  it('matches ASCII digits', () => {
    expect(ANY_DIGIT_RE.test('5')).toBe(true);
  });
  it('matches Arabic-Indic digits', () => {
    expect(ANY_DIGIT_RE.test('٥')).toBe(true);
  });
  it('does not match letters', () => {
    expect(ANY_DIGIT_RE.test('ا')).toBe(false);
    expect(ANY_DIGIT_RE.test('a')).toBe(false);
  });
});
