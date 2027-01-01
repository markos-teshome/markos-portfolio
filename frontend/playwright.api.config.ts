import { defineConfig } from '@playwright/test';

/**
 * The site against a real Django server with a disposable database (backend/tests/e2e_server.py).
 * The site is built in API mode into backend/var, so dist/ is not touched.
 */
const outDir = '../backend/var/e2e-dist';
const python = process.platform === 'win32' ? '..\\backend\\.venv\\Scripts\\python.exe' : '../backend/.venv/bin/python';

export default defineConfig({
  testDir: './e2e-api',
  workers: 1,
  reporter: 'list',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:4174',
    actionTimeout: 40_000, // This laptop can stall for many seconds. What the tests check is the same.
    channel: 'chrome',
    contextOptions: { reducedMotion: 'reduce' },
    viewport: { width: 1366, height: 768 },
  },
  webServer: [
    {
      command: `${python} ../backend/tests/e2e_server.py`,
      url: 'http://127.0.0.1:8010/api/v1/settings/',
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
      // Built after Django answers, because the page titles of projects come from it.
      command: `npx vite build --mode api --outDir ${outDir} --emptyOutDir && npx vite preview --mode api --outDir ${outDir} --port 4174 --strictPort`,
      url: 'http://localhost:4174',
      env: { VITE_API_BASE_URL: 'http://127.0.0.1:8010/api/v1/' },
      timeout: 180_000,
      reuseExistingServer: Boolean(process.env.E2E_REUSE_SITE), // Skips the build while working on the tests.
    },
  ],
});
