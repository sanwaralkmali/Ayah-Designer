#!/usr/bin/env node
// Converts Tanzil "text-2" format (one verse per line, "surah|ayah|text") into
// data/quran-tanzil-uthmani.json keyed [surah][ayah] → text.
//
// R5 / R8 compliance: the verse text is preserved BYTE-FOR-BYTE. No regex over
// the text portion. We split on the first two `|` characters to allow for any
// `|` that might appear in the verse (it doesn't, but the splitter is paranoid).
//
// Shape of output:
//   {
//     "1": { "1": "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "2": "...", ... },
//     "2": { ... },
//     ...
//     "114": { ... }
//   }
//
// Future enrichment with juz/page/hizbQuarter requires a different Tanzil download
// (XML format) — out of scope for v1; document in ARCHITECTURE if added.

import { readFileSync } from 'node:fs';

const path = process.argv[2];
if (!path) {
  console.error('usage: node tooling/tanzil-to-json.mjs <quran-uthmani.txt>');
  process.exit(2);
}

const raw = readFileSync(path, 'utf8');
// Tanzil files start with a UTF-8 BOM in some downloads; strip it.
const text = raw.charCodeAt(0) === 0xFEFF ? raw.slice(1) : raw;

const corpus = {};
let lineNo = 0;
let parsedCount = 0;

for (const rawLine of text.split('\n')) {
  lineNo++;
  // Trim ONLY the trailing CR / whitespace at end of line — never touch the
  // verse content itself. Tanzil delivery sometimes has \r\n line endings.
  const line = rawLine.replace(/\r$/, '');
  if (!line) continue;
  // Tanzil text-2 sometimes includes a license/attribution footer prefixed
  // with `#` or starting with a non-numeric line. Skip non-data lines safely.
  if (!/^\d+\|/.test(line)) continue;

  // Split on first two | only (verse text never contains | in Tanzil exports,
  // but we're paranoid — supporting it costs nothing).
  const firstPipe  = line.indexOf('|');
  const secondPipe = line.indexOf('|', firstPipe + 1);
  if (firstPipe < 0 || secondPipe < 0) continue;

  const surahNum = Number.parseInt(line.slice(0, firstPipe), 10);
  const ayahNum  = Number.parseInt(line.slice(firstPipe + 1, secondPipe), 10);
  const verse    = line.slice(secondPipe + 1);

  if (!Number.isInteger(surahNum) || !Number.isInteger(ayahNum)) {
    console.error(`tanzil-to-json: malformed line ${lineNo}: ${line.slice(0, 60)}...`);
    continue;
  }
  if (surahNum < 1 || surahNum > 114) {
    console.error(`tanzil-to-json: out-of-range surah ${surahNum} on line ${lineNo}`);
    continue;
  }
  if (ayahNum < 1) {
    console.error(`tanzil-to-json: invalid ayah number ${ayahNum} on line ${lineNo}`);
    continue;
  }

  const sk = String(surahNum);
  if (!corpus[sk]) corpus[sk] = {};
  corpus[sk][String(ayahNum)] = verse;
  parsedCount++;
}

// Sanity: Hafs Uthmani should yield exactly 6236 ayahs across 114 surahs.
const surahCount = Object.keys(corpus).length;
if (surahCount !== 114) {
  console.error(`tanzil-to-json: expected 114 surahs, parsed ${surahCount}`);
  process.exit(1);
}
if (parsedCount !== 6236) {
  console.error(`tanzil-to-json: expected 6236 ayahs (Hafs), parsed ${parsedCount}`);
  process.exit(1);
}

// Spot-check three known ayah counts. Catches a malformed download without
// requiring the full Phase-5 test suite to be wired up yet.
const expectedCounts = { 1: 7, 2: 286, 114: 6 };
for (const [s, expected] of Object.entries(expectedCounts)) {
  const got = Object.keys(corpus[s]).length;
  if (got !== expected) {
    console.error(`tanzil-to-json: surah ${s} has ${got} ayahs, expected ${expected}`);
    process.exit(1);
  }
}

process.stdout.write(JSON.stringify(corpus));
console.error(`tanzil-to-json: ok — ${surahCount} surahs, ${parsedCount} ayahs`);
