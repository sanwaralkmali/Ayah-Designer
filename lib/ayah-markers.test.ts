// R6 + R7 + R8 invariants — the paste-detect path that pulls verse numbers
// out of pasted Arabic text. Both bracket orderings, both digit families,
// whitespace collapse, and the buildVerseRangeString pretty-printer are
// regression-sensitive: every change in the paste UX should be backed by a
// test here.

import { describe, it, expect } from 'vitest';
import {
  AYAH_MARKER_RE,
  extractAyahMarkers,
  buildVerseRangeString,
} from './ayah-markers';

describe('AYAH_MARKER_RE', () => {
  it('matches ﴾N﴿ with ASCII digits', () => {
    expect('﴾1﴿'.match(AYAH_MARKER_RE)).not.toBeNull();
  });

  it('matches ﴾N﴿ with Arabic-Indic digits', () => {
    expect('﴾١﴿'.match(AYAH_MARKER_RE)).not.toBeNull();
  });

  it('matches ﴿N﴾ (reversed bracket order)', () => {
    expect('﴿1﴾'.match(AYAH_MARKER_RE)).not.toBeNull();
  });

  it('tolerates whitespace inside brackets', () => {
    expect('﴾  ٤٢  ﴿'.match(AYAH_MARKER_RE)).not.toBeNull();
  });
});

describe('extractAyahMarkers', () => {
  it('extracts ASCII digits inside Quranic brackets', () => {
    const { numbers } = extractAyahMarkers('بسم ﴾1﴿ الله ﴾2﴿');
    expect(numbers).toEqual([1, 2]);
  });

  it('extracts Arabic-Indic digits', () => {
    const { numbers } = extractAyahMarkers('﴾١﴿ ﴾٢﴿ ﴾٣﴿');
    expect(numbers).toEqual([1, 2, 3]);
  });

  it('handles mixed digit families in one paste', () => {
    const { numbers } = extractAyahMarkers('﴾1﴿ then ﴾٢﴿ then ﴾3﴿');
    expect(numbers).toEqual([1, 2, 3]);
  });

  it('strips markers from cleaned output and collapses whitespace', () => {
    const { cleaned } = extractAyahMarkers('بسم ﴾1﴿  الله    ﴾2﴿ الرحمن');
    expect(cleaned).toBe('بسم الله الرحمن');
  });

  it('returns no numbers when input has none', () => {
    expect(extractAyahMarkers('plain text').numbers).toEqual([]);
  });

  it('handles empty input gracefully', () => {
    expect(extractAyahMarkers('').numbers).toEqual([]);
    expect(extractAyahMarkers('').cleaned).toBe('');
  });

  it('parses multi-digit numbers correctly', () => {
    const { numbers } = extractAyahMarkers('﴾100﴿ ﴾٢٨٢﴿');
    expect(numbers).toEqual([100, 282]);
  });
});

describe('buildVerseRangeString', () => {
  it('returns empty string for no numbers', () => {
    expect(buildVerseRangeString([])).toBe('');
  });

  it('formats a single ayah as one Arabic-Indic digit', () => {
    expect(buildVerseRangeString([5])).toBe('٥');
  });

  it('formats a consecutive run as start - end', () => {
    expect(buildVerseRangeString([1, 2, 3, 4])).toBe('١ - ٤');
  });

  it('formats a non-consecutive list as comma-separated', () => {
    expect(buildVerseRangeString([1, 3, 7])).toBe('١، ٣، ٧');
  });

  it('sorts before checking consecutiveness', () => {
    expect(buildVerseRangeString([4, 2, 3, 1])).toBe('١ - ٤');
  });
});
