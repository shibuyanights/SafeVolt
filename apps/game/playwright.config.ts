import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: './e2e',
  forbidOnly: !!process.env['CI'],
  // Movement tests run in real time on software WebGL; more parallel browsers starve the
  // render loop (fps collapses under CPU contention) and make walking tests miss their marks.
  workers: 2,
  timeout: 60_000,
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  // Small viewport: CI renders WebGL in software; tests that need a size set their own.
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 640, height: 360 } },
    },
  ],
  // Smoke-test the production build, exactly as it will be served.
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
