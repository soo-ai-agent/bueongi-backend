import { defineConfig, devices } from '@playwright/test';

const defaultBaseURL = 'https://localhost:3620';
const baseURL = process.env.E2E_BASE_URL ?? defaultBaseURL;
const useExternalServer = process.env.E2E_USE_EXTERNAL_SERVER === '1';

export default defineConfig({
  testDir: 'tests/e2e',

  outputDir: 'test-results',

  retries: process.env.CI ? 2 : 0,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  ignoreSnapshots: !!process.env.CI,

  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
  ],

  use: {
    baseURL,
    ignoreHTTPSErrors: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['iPhone 13'], browserName: 'chromium' },
    },
  ],

  ...(useExternalServer
    ? {}
    : {
        webServer: {
          command: 'npm run dev',
          url: `${defaultBaseURL}/guardian.html`,
          ignoreHTTPSErrors: true,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
      }),
});
