import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT) || 3917;

/**
 * Smoke tests for the critical user flows, run against a production build
 * (`bun run build` first). Locally an already-running server on PORT is reused.
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // A cold production server on a busy machine (e.g. right after `next build`) can
  // take several seconds for the first dynamic renders; 5s default was flaky.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `bun run start -p ${PORT}`,
    // Every test request comes from the same local IP; lift the per-IP limits so
    // rate limiting (covered by unit tests) cannot make smoke tests flaky.
    env: {
      RADAR_SEARCH_RATE_LIMIT_PER_MINUTE: '10000',
      RADAR_PAGE_RATE_LIMIT_PER_MINUTE: '10000',
      RADAR_CLICK_RATE_LIMIT_PER_MINUTE: '10000',
    },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
