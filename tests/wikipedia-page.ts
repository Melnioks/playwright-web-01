import { expect, type Page } from '@playwright/test';
import { containsMillFact } from './mill-fact';

export function wikipediaPage(page: Page) {
  const paragraphs = page.getByRole('main').locator('p').filter({ visible: true, hasText: /Oliver\s+Evans/i });

  return {
    async expectTitle(title: string) {
      await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
    },

    async millFactParagraph() {
      let index = -1;
      await expect.poll(async () => {
        const texts = await paragraphs.allInnerTexts();
        index = texts.findIndex(containsMillFact);
        // Include the observed text in the failure report.
        return index >= 0 ? true : texts;
      }, {
        message: "Expected Oliver Evans's 1785 flour mill to be the first fully automated industrial process",
      }).toBe(true);
      return paragraphs.nth(index);
    },
  };
}
