// VerseContents render-tree integrity. The verse panel is the load-bearing
// surface of the whole app; a regression in conditional rendering (basmala
// toggle, dark-mode bg, panel-shape dispatcher, font-class application,
// data-attr emission) shows up here as a missing element or wrong class.
//
// Tests focus on render outputs, NOT styling — there's no point asserting
// "the rounded-lg class is present" when CSS values are what users actually
// see and Tailwind classes can change without changing rendered output.

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import VerseContents from './VerseContents';
import { VERSE_INITIAL, type VerseState } from '@/lib/zustand/verse-store';

const SAMPLE_VERSE = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

function renderWithState(overrides: Partial<VerseState>) {
  const state: VerseState = { ...VERSE_INITIAL, ...overrides };
  return render(<VerseContents state={state} verseText={SAMPLE_VERSE} />);
}

describe('VerseContents', () => {
  it('renders the verse text passed via props', () => {
    renderWithState({});
    expect(screen.getByText(SAMPLE_VERSE)).toBeInTheDocument();
  });

  it('renders the bismillah glyph when state.basmala is true', () => {
    renderWithState({ basmala: true });
    expect(screen.getByText('﷽')).toBeInTheDocument();
  });

  it('omits the bismillah when state.basmala is false', () => {
    renderWithState({ basmala: false });
    expect(screen.queryByText('﷽')).not.toBeInTheDocument();
  });

  it('renders the surah label when state.surahInfo is true', () => {
    renderWithState({ surahInfo: true, surah: 1 });
    expect(screen.getByText(/سورة/)).toBeInTheDocument();
  });

  it('omits the surah label when state.surahInfo is false', () => {
    renderWithState({ surahInfo: false });
    expect(screen.queryByText(/سورة/)).not.toBeInTheDocument();
  });

  it('emits data-mode="dark" when darkMode is true', () => {
    const { container } = renderWithState({ darkMode: true });
    expect(container.querySelector('[data-mode="dark"]')).not.toBeNull();
  });

  it('emits data-mode="light" when darkMode is false', () => {
    const { container } = renderWithState({ darkMode: false });
    expect(container.querySelector('[data-mode="light"]')).not.toBeNull();
  });

  it('emits data-frame matching state.frame', () => {
    const { container } = renderWithState({ frame: 'mihrab' });
    expect(container.querySelector('[data-frame="mihrab"]')).not.toBeNull();
  });

  it('emits data-bg matching state.bg on the bg layer', () => {
    const { container } = renderWithState({ bg: 'parchment' });
    expect(container.querySelector('[data-bg="parchment"]')).not.toBeNull();
  });

  it('emits data-theme matching state.theme', () => {
    const { container } = renderWithState({ theme: 'emerald' });
    expect(container.querySelector('[data-theme="emerald"]')).not.toBeNull();
  });

  it('emits data-corner matching state.corner', () => {
    const { container } = renderWithState({ corner: 'classic' });
    expect(container.querySelector('[data-corner="classic"]')).not.toBeNull();
  });

  it('emits data-verse-shadow on the verse <p> for the gold-foil variant', () => {
    const { container } = renderWithState({ verseTextShadow: 'gold-foil' });
    expect(container.querySelector('[data-verse-shadow="gold-foil"]')).not.toBeNull();
  });

  it('applies the font-class corresponding to state.font', () => {
    const { container } = renderWithState({ font: 'markazi' });
    // The verse <p> wears the font class. Use the verse-text-content marker
    // (Phase C class added for the typography-vars CSS rule) to find it.
    const verseEl = container.querySelector('.verse-text-content');
    expect(verseEl).not.toBeNull();
    expect(verseEl?.className).toContain('font-markazi');
  });

  it('does NOT render print-guides by default', () => {
    const { container } = renderWithState({ showPrintGuides: false });
    expect(container.querySelector('[data-no-capture="true"]')).toBeNull();
  });

  it('renders print-guides overlay when showPrintGuides is true', () => {
    const { container } = renderWithState({ showPrintGuides: true });
    expect(container.querySelector('[data-no-capture="true"]')).not.toBeNull();
  });

  it('falls back to placeholder when verseText is empty', () => {
    render(<VerseContents state={VERSE_INITIAL} verseText="" />);
    // The verse <p> shows '—' when verseText is falsy.
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});
