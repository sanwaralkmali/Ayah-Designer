// Barrel export for the typed catalogues. Phase-3 step-3 deliverable.

export * from './cert-copy';
export * from './backgrounds';
export * from './palettes';
export * from './presets';
export * from './font-stack';
export { SURAHS, type Surah } from './surahs';
// data/fonts.ts is intentionally NOT re-exported — it triggers next/font side-effects
// and should only be imported by app/layout.tsx (and any other route that needs the
// raw font objects). Importing it from here would side-effect every file that imports
// the data barrel.
