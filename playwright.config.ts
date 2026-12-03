import { defineConfig } from '@playwright/test';

const localRun = process.env.WEB_01_LOCAL === '1';

export default defineConfig({
  testDir: './tests',
  retries: 0,
  use: {
    browserName: 'chromium',
    headless: false,
    locale: 'en-US',
  },
  reporter: [['html', {
    outputFolder: localRun ? 'playwright-report/local' : 'playwright-report/live',
    open: 'never',
  }]],
});
