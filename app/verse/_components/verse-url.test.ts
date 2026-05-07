// URL round-trip suite — every state field that's URL-canonical must survive
// serializeVerse → parseVerse with byte-perfect equality, and tampered URL
// values must be rejected (clamped or dropped, never crashing the parser).
//
// This is the spine of share-link reliability. A regression here silently
// sends recipients to a different design than the one the sender intended.

import { describe, it, expect } from 'vitest';
import { serializeVerse, parseVerse } from './verse-url';
import { VERSE_INITIAL, type VerseState } from '@/lib/zustand/verse-store';

describe('serializeVerse', () => {
  it('produces an empty querystring when state matches VERSE_INITIAL', () => {
    expect(serializeVerse(VERSE_INITIAL).toString()).toBe('');
  });

  it('omits keys whose values match the default', () => {
    const params = serializeVerse({ ...VERSE_INITIAL, surah: 1, ayahFrom: 1, ayahTo: 1 });
    expect(params.has('surah')).toBe(false);
    expect(params.has('from')).toBe(false);
    expect(params.has('to')).toBe(false);
  });

  it('emits short keys for citation', () => {
    const params = serializeVerse({ ...VERSE_INITIAL, surah: 93, ayahFrom: 5, ayahTo: 5 });
    expect(params.get('surah')).toBe('93');
    expect(params.get('from')).toBe('5');
  });

  it('emits "1"/"0" for boolean toggles', () => {
    const off = serializeVerse({ ...VERSE_INITIAL, basmala: false });
    expect(off.get('basmala')).toBe('0');
    const onSurahInfo = serializeVerse({ ...VERSE_INITIAL, surahInfo: true });
    expect(onSurahInfo.get('surahInfo')).toBe('1');
  });

  it('includes upload-prefixed bg values (Phase E IDB persistence)', () => {
    const params = serializeVerse({ ...VERSE_INITIAL, bg: 'upload-abc123' });
    expect(params.get('bg')).toBe('upload-abc123');
  });

  it('omits accentColor when null (= "follow theme")', () => {
    const params = serializeVerse({ ...VERSE_INITIAL, accentColor: null });
    expect(params.has('accent')).toBe(false);
  });

  it('emits accentColor as bare hex when set', () => {
    const params = serializeVerse({ ...VERSE_INITIAL, accentColor: 'd4af37' });
    expect(params.get('accent')).toBe('d4af37');
  });
});

describe('parseVerse', () => {
  it('returns empty partial for empty input', () => {
    expect(parseVerse(new URLSearchParams())).toEqual({});
  });

  it('round-trips a complex Phase-E design', () => {
    const state: VerseState = {
      ...VERSE_INITIAL,
      surah:              93,
      ayahFrom:           5,
      ayahTo:             5,
      bg:                 'parchment',
      font:               'markazi',
      color:              '1f6b34',
      ratio:              'portrait',
      frame:              'mihrab',
      corner:             'classic',
      theme:              'gold',
      basmala:            false,
      surahInfo:          true,
      dividers:           true,
      darkMode:           true,
      verseTextShadow:    'gold-foil',
      verseFontWeight:    600,
      verseFontStyle:     'italic',
      verseLetterSpacing: 5,
      accentColor:        'd4af37',
      bgDim:              30,
      bgBlur:             4,
      bgBrightness:       110,
    };
    const params = serializeVerse(state);
    const parsed = parseVerse(params);

    // Every URL-canonical field must survive the round-trip exactly.
    const checks: Array<keyof VerseState> = [
      'surah', 'ayahFrom', 'ayahTo', 'bg', 'font', 'color', 'ratio',
      'frame', 'corner', 'theme', 'basmala', 'surahInfo', 'dividers', 'darkMode',
      'verseTextShadow', 'verseFontWeight', 'verseFontStyle', 'verseLetterSpacing',
      'accentColor', 'bgDim', 'bgBlur', 'bgBrightness',
    ];
    for (const k of checks) {
      expect(parsed[k], `field ${String(k)}`).toBe(state[k]);
    }
  });

  it('clamps surah to 1..114', () => {
    expect(parseVerse(new URLSearchParams('surah=200')).surah).toBeUndefined();
    expect(parseVerse(new URLSearchParams('surah=0')).surah).toBeUndefined();
    expect(parseVerse(new URLSearchParams('surah=1')).surah).toBe(1);
    expect(parseVerse(new URLSearchParams('surah=114')).surah).toBe(114);
  });

  it('rejects invalid hex colors', () => {
    expect(parseVerse(new URLSearchParams('color=zzzzzz')).color).toBeUndefined();
    expect(parseVerse(new URLSearchParams('color=abc')).color).toBeUndefined();
    expect(parseVerse(new URLSearchParams('color=1f6b34')).color).toBe('1f6b34');
  });

  it('rejects unknown enum values silently', () => {
    expect(parseVerse(new URLSearchParams('frame=wat')).frame).toBeUndefined();
    expect(parseVerse(new URLSearchParams('font=papyrus')).font).toBeUndefined();
  });

  it('clamps bg readability sliders to their UI ranges', () => {
    expect(parseVerse(new URLSearchParams('dim=999')).bgDim).toBeUndefined();
    expect(parseVerse(new URLSearchParams('blur=99')).bgBlur).toBeUndefined();
    expect(parseVerse(new URLSearchParams('bright=10')).bgBrightness).toBeUndefined();
    expect(parseVerse(new URLSearchParams('bright=140')).bgBrightness).toBe(140);
  });

  it('treats bg as open-ended (preserves upload ids and unknown bgs)', () => {
    expect(parseVerse(new URLSearchParams('bg=upload-xyz')).bg).toBe('upload-xyz');
    expect(parseVerse(new URLSearchParams('bg=future-bg-id')).bg).toBe('future-bg-id');
  });
});
