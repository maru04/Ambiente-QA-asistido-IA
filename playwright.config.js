import { defineConfig } from '@playwright/test';

const appVersion = process.env.APP_VERSION ?? 'v1';

export default defineConfig({
  testDir: '.',

  testMatch: [
    'tests/**/*.spec.js',
    'generated/**/*.spec.js'
  ],

  timeout: 30_000,

  expect: {
    timeout: 5_000
  },

  use: {
    baseURL: 'http://127.0.0.1:3000',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure'
  },

  reporter: [
    ['list'],
    ['html', {
      outputFolder: 'playwright-report',
      open: 'never'
    }]
  ],

  webServer: {
    command: 'node app/server.js',
    url: 'http://127.0.0.1:3000/health',
    reuseExistingServer: false,
    timeout: 30_000,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      ...process.env,
      APP_VERSION: appVersion,
      PORT: '3000'
    }
  }
});