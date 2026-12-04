import { test as base } from '@playwright/test';

export interface Web01Options {
  mockData: boolean;
  captchaWaitMs: number;
  keepBlockedPage: boolean;
}

export const test = base.extend<Web01Options>({
  mockData: [false, { option: true }],
  captchaWaitMs: [0, { option: true }],
  keepBlockedPage: [false, { option: true }],
});
