// /verse — Server Component. Reads URL searchParams, fetches the requested
// verse range from the Tanzil corpus (R5: corpus-sourced, never hand-typed),
// and hands the text to <VerseDesigner> as a prop. Each URL change triggers
// a Server re-render → fresh verseText → Client re-renders.

import { getRange } from '@/lib/quran';
import { SURAHS } from '@/data';
import VerseDesigner from './_components/VerseDesigner';

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function pickInt(v: string | string[] | undefined, fallback: number, lo: number, hi: number): number {
  const raw = Array.isArray(v) ? v[0] : v;
  if (!raw) return fallback;
  const n = parseInt(raw, 10);
  if (!Number.isInteger(n) || n < lo || n > hi) return fallback;
  return n;
}

export default async function VersePage({ searchParams }: Props) {
  const sp = await searchParams;

  const surah = pickInt(sp.surah, 1, 1, 114);
  const surahMeta = SURAHS.find((s) => s.number === surah)!;
  const from = pickInt(sp.from, 1, 1, surahMeta.ayahs);
  const to   = pickInt(sp.to,   from, from, surahMeta.ayahs);

  const verses = getRange(surah, from, to);
  const verseText = verses.join(' ');

  return <VerseDesigner verseText={verseText} />;
}
