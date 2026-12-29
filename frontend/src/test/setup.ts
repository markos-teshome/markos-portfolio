import '@testing-library/jest-dom/vitest'; // Types.
import * as matchers from '@testing-library/jest-dom/matchers';
import { cleanup } from '@testing-library/react';

// jsdom has no layout or media queries; these stand-ins let components mount.
// Tests of plain logic run in the Node environment, where there is no window.
if (typeof window !== 'undefined') {
  // Each test file has its own `expect`, but modules are shared, so extend it here every time.
  expect.extend(matchers);

  // Component test files share one jsdom, so each file must register its own cleanup.
  afterEach(cleanup);

  window.matchMedia ??= (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;

  window.scrollTo = () => undefined;

  globalThis.IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  } as unknown as typeof IntersectionObserver;
}
