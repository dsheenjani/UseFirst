import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './client/e2e',
  globalSetup: './client/e2e/globalSetup.js',
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    viewport: { width: 1280, height: 800 },
    trace: 'retain-on-failure',
  },
});
