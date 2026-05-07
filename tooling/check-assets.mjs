#!/usr/bin/env node
// tooling/check-assets.mjs — runs in `next build`'s prebuild + on CI.
// See ARCHITECTURE.md §6.1: every catalogued asset's `src` MUST resolve at
// build time. The legacy's three broken cert images can never recur because
// the build fails before the page renders.
//
// Why hardcoded list (and not parsed from data/backgrounds.ts):
// node can't import TS without a transpiler; tsx adds a build-time dependency
// for what is a 20-line stable list. The list is kept in sync with
// data/backgrounds.ts manually — every PR that touches one touches both.
// Drift is visible in code review and (Phase 6) in a parity unit test.

import { access } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const EXPECTED = [
  // Photo backgrounds (data/backgrounds.ts → PHOTO_BACKGROUNDS)
  'backgrounds/background-1.jpg',
  'backgrounds/background-2.jpg',
  'backgrounds/background-3.jpg',
  'backgrounds/background-4.jpg',
  'backgrounds/background-5.jpg',
  // Reference-tuned (sourced for lamar/layal/shatha — see OPEN-QUESTIONS.md Q4):
  // commented out until Unsplash sourcing lands. Until then, references render
  // against background-3 / background-1 etc.
  // 'backgrounds/forest.jpg',
  // 'backgrounds/ocean.jpg',
  // 'backgrounds/ornament-burgundy.jpg',

  // Corner ornaments (data/backgrounds.ts → CORNER_ORNAMENTS, src !== null)
  'icons/ornament.png',
  'icons/colored-pattern.png',     // renamed from "colored pattern.png" (kill the space)
  'icons/outline-pattern.png',     // renamed from "pattern.png" for clarity
  'icons/pattern-3.png',           // renamed from "pattern 3.png"
  'icons/pattern-4.png',           // renamed from "pattern 4.png"
  'icons/islamic-pattern.png',
  'icons/bismillah.png',
  'icons/rub-el-hizb.png',
  'icons/pattern-5.png',           // renamed from "pattern 5.png"

  // Cert assets (data/backgrounds.ts → CERT_ASSETS)
  'tulip.png',
  'icons/quran.png',
];

const missing = [];
for (const rel of EXPECTED) {
  try {
    await access(join(root, 'public', rel));
  } catch {
    missing.push(rel);
  }
}

if (missing.length > 0) {
  console.error('check-assets: missing files (must exist under public/):');
  for (const m of missing) console.error(`  - public/${m}`);
  console.error('');
  console.error('Run the legacy → public/ asset copy, or update the EXPECTED list in this script.');
  process.exit(1);
}

console.log(`check-assets: ok — ${EXPECTED.length} catalogued assets resolved.`);
