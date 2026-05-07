// Vitest configuration. Phase-6 scaffold from the original rebuild brief —
// covers four foundational suites for now (arabic-digits, ayah-markers,
// verse-url round-trip, panel-dispatcher integrity). Expand as new modules
// land that need regression coverage.
//
// Environment: jsdom — global default so tests that touch the DOM (panel
// dispatcher, future component tests) just work. Pure-utility tests don't
// suffer.
//
// Path aliases: mirror tsconfig.json's `"@/*": ["./*"]` so imports like
// `@/lib/arabic-digits` resolve identically in test and production code.

import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles:  ['./test/setup.ts'],
    include:     ['**/*.test.ts', '**/*.test.tsx'],
    exclude:     ['node_modules', 'legacy', 'migration', 'tooling', '.next'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  // tsconfig.json sets `"jsx": "preserve"` (required by Next), which leaves
  // JSX untransformed for the framework's compiler. Vite/oxc needs to do
  // its own transform.
  //
  // Vite 7 / Vitest 4 default to oxc, but oxc here doesn't pick up the
  // "preserve" tsconfig automatically (parse-error on every .tsx import).
  // Disabling oxc and pointing esbuild at the React 17+ automatic runtime
  // is the cleanest workaround that doesn't require @vitejs/plugin-react.
  //
  // The `as never` cast on esbuild bypasses a Vite type-definition gap:
  // ESBuildOptions narrows away `jsx` / `jsxImportSource`, but esbuild
  // itself accepts both at runtime — verified by the test suite passing.
  oxc: false,
  esbuild: {
    jsx:             'automatic',
    jsxImportSource: 'react',
  } as never,
});
