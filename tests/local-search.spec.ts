import { expect } from '@playwright/test';
import { test } from './web-01-test';

test('The mock rejects unrelated, missing and duplicate search terms', async ({ page }) => {
  for (const params of ['q=banana', '', 'q=automation&q=banana']) {
    const response = await page.goto(`/search?${params}`);
    expect(response?.status(), params).toBe(400);
    await expect(page.getByRole('link')).toHaveCount(0);
  }
});
