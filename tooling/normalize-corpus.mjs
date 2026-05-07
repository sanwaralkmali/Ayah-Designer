#!/usr/bin/env node
// Deterministic normalization for the Tanzil-corpus checksum.
// See ARCHITECTURE.md §6.3.1 [G2 locked]: hash the normalized output, not the
// file bytes and not the converter script. Three properties locked:
//   1. Deep-sorted keys at every level (collation-stable).
//   2. No whitespace (JSON.stringify(_, null, 0)).
//   3. LF line endings, no trailing newline (defends core.autocrlf=true on Windows).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    const out = {};
    for (const k of Object.keys(value).sort()) out[k] = sortKeys(value[k]);
    return out;
  }
  return value;
}

export function normalize(json) {
  return JSON.stringify(sortKeys(json), null, 0).replace(/\r\n/g, '\n');
}

// CLI: node tooling/normalize-corpus.mjs <path.json>  →  prints normalized JSON to stdout.
// Cross-platform main-module check: resolve both sides through fileURLToPath +
// path.resolve so Windows path separators and relative argv[1] don't break the
// comparison (the bug that produced an empty SHA on the first install attempt).
const __filename = fileURLToPath(import.meta.url);
const isMain = process.argv[1] && resolve(process.argv[1]) === __filename;
if (isMain) {
  const path = process.argv[2];
  if (!path) {
    console.error('usage: node tooling/normalize-corpus.mjs <path.json>');
    process.exit(2);
  }
  const json = JSON.parse(readFileSync(path, 'utf8'));
  process.stdout.write(normalize(json));
}
