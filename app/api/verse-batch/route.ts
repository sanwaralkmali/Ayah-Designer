// /api/verse-batch — POST handler.
// Accepts a JSON body of rows from a parsed bulk CSV, fetches each row's
// verse text from the Tanzil corpus server-side (R5: corpus-sourced, never
// hand-typed), returns the rows enriched with `verseText`.
//
// The 50-row cap is enforced here AND in the client (defence in depth).
// The client refuses to submit > 50 rows; the server still validates so a
// hand-crafted POST can't slip past the runtime constraint.

import type { NextRequest } from 'next/server';
import { getRange } from '@/lib/quran';
import { SURAHS } from '@/data';

const ROW_CAP = 50;

type RowIn = {
  name?:         unknown;
  surahNumber?:  unknown;
  ayahFrom?:     unknown;
  ayahTo?:       unknown;
  backgroundId?: unknown;
  fontId?:       unknown;
  textColor?:    unknown;
  showName?:     unknown;
};

type RowOut = {
  name:          string;
  surahNumber:   number;
  ayahFrom:      number;
  ayahTo:        number;
  verseText:     string;
  backgroundId?: string;
  fontId?:       string;
  textColor?:    string;
  showName?:     boolean;
};

function isPositiveInt(v: unknown, lo: number, hi: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
}

export async function POST(request: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (typeof body !== 'object' || body === null || !('rows' in body)) {
    return Response.json({ error: 'rows array required' }, { status: 400 });
  }

  const inputRows = (body as { rows: unknown }).rows;
  if (!Array.isArray(inputRows)) {
    return Response.json({ error: 'rows must be an array' }, { status: 400 });
  }

  if (inputRows.length > ROW_CAP) {
    return Response.json(
      { error: 'too_many_rows', limit: ROW_CAP, attempted: inputRows.length },
      { status: 400 },
    );
  }

  const enriched: RowOut[] = [];

  for (let i = 0; i < inputRows.length; i++) {
    const r = inputRows[i] as RowIn;

    if (typeof r.name !== 'string' || !r.name.trim()) {
      return Response.json({ error: 'invalid_row', rowIndex: i, field: 'name' }, { status: 400 });
    }
    if (!isPositiveInt(r.surahNumber, 1, 114)) {
      return Response.json({ error: 'invalid_row', rowIndex: i, field: 'surahNumber' }, { status: 400 });
    }
    const surahMeta = SURAHS.find((s) => s.number === r.surahNumber);
    const maxAyah = surahMeta?.ayahs ?? 0;
    if (!isPositiveInt(r.ayahFrom, 1, maxAyah)) {
      return Response.json({ error: 'invalid_row', rowIndex: i, field: 'ayahFrom' }, { status: 400 });
    }
    const ayahTo = isPositiveInt(r.ayahTo, r.ayahFrom, maxAyah) ? r.ayahTo : r.ayahFrom;

    const verses = getRange(r.surahNumber, r.ayahFrom, ayahTo);
    const verseText = verses.join(' ');

    const out: RowOut = {
      name:        r.name.trim(),
      surahNumber: r.surahNumber,
      ayahFrom:    r.ayahFrom,
      ayahTo,
      verseText,
    };

    if (typeof r.backgroundId === 'string' && r.backgroundId.trim()) out.backgroundId = r.backgroundId.trim();
    if (typeof r.fontId       === 'string' && r.fontId.trim())       out.fontId       = r.fontId.trim();
    if (typeof r.textColor    === 'string' && r.textColor.trim())    out.textColor    = r.textColor.trim();
    if (typeof r.showName     === 'boolean')                          out.showName     = r.showName;

    enriched.push(out);
  }

  return Response.json({ rows: enriched });
}
