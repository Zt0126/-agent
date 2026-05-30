import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'html',
  testIgnore: /vite\.spec\.ts/,

  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    channel: 'chrome',
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: process.env.CI
    ? []
    : [
        {
          command: 'pnpm dev:next',
          env: { NEXT_PUBLIC_DATA_MODE: 'demo' },
          url: 'http://localhost:3000',
          reuseExistingServer: false,
          timeout: 30000,
        },
      ],
})
