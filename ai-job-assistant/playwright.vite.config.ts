import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: /vite\.spec\.ts/,
  fullyParallel: true,
  reporter: process.env.CI ? 'github' : 'html',
  use: {
    baseURL: 'http://localhost:5173',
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
          command: 'pnpm dev:vite',
          env: { NEXT_PUBLIC_DATA_MODE: 'demo' },
          url: 'http://localhost:5173',
          reuseExistingServer: true,
          timeout: 30000,
        },
      ],
})
