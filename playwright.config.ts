import { defineConfig } from '@playwright/test';
import type { Web01Options } from './tests/web-01-test';

const local = process.env.WEB_01_LOCAL === '1';
const captchaWaitMs = process.env.WEB_01_MANUAL_CAPTCHA === '1' ? 120_000 : 0;
const keepBlockedPage = process.env.WEB_01_KEEP_BLOCK_PAGE === '1';
const headless = process.env.WEB_01_HEADLESS === undefined ? local : process.env.WEB_01_HEADLESS === '1';
const scenario = 'automation.spec.ts';

export default defineConfig<Web01Options>({
  testDir: './tests',
  retries: 0,
  outputDir: local ? 'test-results/local' : 'test-results/live',
  timeout: 45_000 + captchaWaitMs,
  expect: { timeout: 10_000 },
  use: {
    browserName: 'chromium',
    channel: 'chromium',
    headless: headless && !captchaWaitMs && !keepBlockedPage,
    offline: local,
    locale: 'en-US',
    baseURL: 'https://www.google.com',
    articleURL: 'https://en.wikipedia.org/wiki/Automation',
    actionTimeout: 15_000,
    navigationTimeout: 15_000,
    captchaWaitMs,
    keepBlockedPage,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: local ? [
    { name: 'same tab', testMatch: scenario, use: { mockData: 'same-tab' } },
    { name: 'new tab', testMatch: scenario, use: { mockData: 'new-tab' } },
    { name: 'local checks', testIgnore: scenario, use: { mockData: 'same-tab' } },
  ] : [{ name: 'live', testMatch: scenario }],
  reporter: [['list'], ['html', {
    outputFolder: local ? 'playwright-report/local' : 'playwright-report/live',
    open: 'never',
  }]],
});
