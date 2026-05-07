// Vitest global setup. Loaded by every test via vitest.config.ts setupFiles.
// Pulls in @testing-library/jest-dom matchers (toBeInTheDocument, toHaveAttribute,
// etc.) so component tests can use them without per-file imports.
//
// jsdom doesn't ship a ResizeObserver implementation; useFitText subscribes
// to one inside a useLayoutEffect, so any test that mounts VerseContents
// would crash without this polyfill. The mock is a no-op — render tests
// don't exercise the resize path, and unit tests for useFitText itself
// would replace this with a real spy.

import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

class ResizeObserverMock {
  observe():    void {}
  unobserve():  void {}
  disconnect(): void {}
}
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = ResizeObserverMock as unknown as typeof ResizeObserver;
}

// Tear down rendered components between tests. Vitest doesn't enable test-
// library's auto-cleanup unless `globals: true` is set (we don't), so DOM
// from one test leaks into the next without this. Symptom is "found 2
// elements" errors on assertions that expect exactly one.
afterEach(() => {
  cleanup();
});
