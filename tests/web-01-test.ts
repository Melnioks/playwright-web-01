import { test as base } from '@playwright/test';
import { googleBlockMessage, googlePage } from './google-page';
import { serveLocalSearch, type MockTarget } from './local-search';

export interface Web01Options {
  articleURL: string;
  mockData: false | MockTarget;
  captchaWaitMs: number;
  keepBlockedPage: boolean;
}

export const test = base.extend<Web01Options & { google: ReturnType<typeof googlePage> }>({
  articleURL: ['', { option: true }],
  mockData: [false, { option: true }],
  captchaWaitMs: [0, { option: true }],
  keepBlockedPage: [false, { option: true }],

  page: async ({ page, baseURL, articleURL, mockData }, use) => {
    if (!baseURL) throw new Error('Set the Google baseURL in playwright.config.ts');
    if (mockData) {
      await serveLocalSearch(page.context(), baseURL, articleURL, mockData);
    }
    await use(page);
  },

  google: async ({ page, captchaWaitMs, keepBlockedPage }, use, info) => {
    await use(googlePage(page, captchaWaitMs));

    if (keepBlockedPage && info.error?.message?.includes(googleBlockMessage) && !page.isClosed()) {
      console.log('Google blocked the request. Close the browser tab to finish.');
      await page.waitForEvent('close', { timeout: info.timeout });
    }
  },
});
