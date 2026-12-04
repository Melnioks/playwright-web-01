import { defineConfig } from '@playwright/test';
import type { Web01Options } from './tests/web-01-test';

const mockData = process.env.WEB_01_LOCAL === '1';
const captchaWaitMs = process.env.WEB_01_MANUAL_CAPTCHA === '1' ? 120_000 : 0;

export default defineConfig<Web01Options>({
  testDir: './tests',
  retries: 0,
  timeout: 30_000 + captchaWaitMs,
  use: {
    browserName: 'chromium',
    headless: false,
    locale: 'en-US',
    mockData,
    captchaWaitMs,
    keepBlockedPage: process.env.WEB_01_KEEP_BLOCK_PAGE === '1',
  },
  reporter: [['html', {
    outputFolder: mockData ? 'playwright-report/local' : 'playwright-report/live',
    open: 'never',
  }]],
});
