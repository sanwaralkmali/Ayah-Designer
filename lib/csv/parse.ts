// CSV parser for verse-card bulk uploads.
// Schema is locked in OPEN-QUESTIONS.md Q5 + ARCHITECTURE.md §5:
//   name, surahNumber, ayahFrom, ayahTo, backgroundId, fontId, textColor, showName
//
// Validation rules (every row that fails surfaces in `errors` and is skipped):
//   • name           — trimmed, non-empty (used for filename + optional badge)
//   • surahNumber    — integer 1..114
//   • ayahFrom       — integer 1..surahMeta.ayahs
//   • ayahTo         — integer ayahFrom..surahMeta.ayahs (defaults to ayahFrom if omitted)
//   • backgroundId   — optional, free-form (validated downstream against catalogue)
//   • fontId         — optional, must match a FontId
//   • textColor      — optional, hex without "#" (`/^[0-9a-fA-F]{6}$/`)
//   • showName       — optional, "true" / "false" (case-insensitive)

'use client';

import Papa from 'papaparse';
import { SURAHS } from '@/data';
import type { FontId } from '@/data/font-stack';

const FONT_IDS: ReadonlyArray<FontId> = ['amiri', 'scheherazade', 'noto-naskh', 'lateef', 'cairo', 'aref-ruqaa'];
const HEX_RE = /^[0-9a-fA-F]{6}$/;

export type BulkVerseRow = {
  name:          string;
  surahNumber:   number;
  ayahFrom:      number;
  ayahTo:        number;
  backgroundId?: string;
  fontId?:       FontId;
  textColor?:    string;
  showName?:     boolean;
};

export type ParseError = {
  rowIndex: number;       // 0-based row index in the parsed CSV (header excluded)
  field?:   string;
  message:  string;
};

export type ParseResult =
  | { ok: true;  rows: BulkVerseRow[] }
  | { ok: false; errors: ParseError[]; partialRows: BulkVerseRow[] };

export async function parseVerseCSV(input: File | string): Promise<ParseResult> {
  const text = typeof input === 'string' ? input : await input.text();

  const parsed = Papa.parse<Record<string, string>>(text, {
    header:         true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const errors:   ParseError[]    = [];
  const rows:     BulkVerseRow[]  = [];

  parsed.data.forEach((raw, i) => {
    const row = parseRow(raw, i, errors);
    if (row) rows.push(row);
  });

  if (errors.length > 0) {
    return { ok: false, errors, partialRows: rows };
  }
  return { ok: true, rows };
}

function parseRow(raw: Record<string, string>, i: number, errors: ParseError[]): BulkVerseRow | null {
  const name = (raw.name ?? '').trim();
  if (!name) {
    errors.push({ rowIndex: i, field: 'name', message: 'مطلوب' });
    return null;
  }

  const surahNumber = parseIntOrNaN(raw.surahNumber);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    errors.push({ rowIndex: i, field: 'surahNumber', message: `يجب أن يكون بين 1 و 114 (تم استلام "${raw.surahNumber}")` });
    return null;
  }

  const surahMeta = SURAHS.find((s) => s.number === surahNumber);
  const maxAyah = surahMeta?.ayahs ?? 0;

  const ayahFrom = parseIntOrNaN(raw.ayahFrom);
  if (!Number.isInteger(ayahFrom) || ayahFrom < 1 || ayahFrom > maxAyah) {
    errors.push({ rowIndex: i, field: 'ayahFrom', message: `يجب أن يكون بين 1 و ${maxAyah} للسورة ${surahNumber}` });
    return null;
  }

  let ayahTo = ayahFrom;
  const ayahToRaw = (raw.ayahTo ?? '').trim();
  if (ayahToRaw) {
    const n = parseIntOrNaN(ayahToRaw);
    if (!Number.isInteger(n) || n < ayahFrom || n > maxAyah) {
      errors.push({ rowIndex: i, field: 'ayahTo', message: `يجب أن يكون بين ${ayahFrom} و ${maxAyah}` });
      return null;
    }
    ayahTo = n;
  }

  const row: BulkVerseRow = { name, surahNumber, ayahFrom, ayahTo };

  const bg = (raw.backgroundId ?? '').trim();
  if (bg) row.backgroundId = bg;

  const font = (raw.fontId ?? '').trim();
  if (font) {
    if (!(FONT_IDS as ReadonlyArray<string>).includes(font)) {
      errors.push({ rowIndex: i, field: 'fontId', message: `قيمة غير معروفة "${font}"` });
      return null;
    }
    row.fontId = font as FontId;
  }

  const color = (raw.textColor ?? '').trim();
  if (color) {
    if (!HEX_RE.test(color)) {
      errors.push({ rowIndex: i, field: 'textColor', message: 'يجب أن يكون لوناً ست-رقمي بدون #' });
      return null;
    }
    row.textColor = color;
  }

  const showNameRaw = (raw.showName ?? '').trim().toLowerCase();
  if (showNameRaw === 'true')  row.showName = true;
  if (showNameRaw === 'false') row.showName = false;

  return row;
}

function parseIntOrNaN(v: string | undefined): number {
  if (v === undefined || v === null) return NaN;
  const trimmed = String(v).trim();
  if (!trimmed) return NaN;
  return parseInt(trimmed, 10);
}
