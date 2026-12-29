import { defineConfig } from '@playwright/test';

/** Runs against the production build using the installed Chrome. Run `npm run build` first. */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  workers: 1,
  reporter: 'list',
  timeout: 60_000,
  expect: { timeout: 15_000 }, // This laptop can be slow when other programs are busy.
  use: {
    baseURL: 'http://localhost:4173',
    channel: 'chrome',
    contextOptions: { reducedMotion: 'reduce' },
    colorScheme: 'dark',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
