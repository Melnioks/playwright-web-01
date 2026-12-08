import { test } from './web-01-test';
import { wikipediaPage } from './wikipedia-page';

test('WEB-01 — Google search and Wikipedia fact check', async ({ google, articleURL }, testInfo) => {
  await test.step('Open Google and reject optional cookies', () => google.open());
  await test.step('Search for "automation"', () => google.searchFor('automation'));

  const article = await test.step('Open the English Wikipedia result for Automation', async () => {
    const page = await google.openWikipediaResult(articleURL, 'Automation');
    const article = wikipediaPage(page);
    await article.expectTitle('Automation');
    await testInfo.attach('Wikipedia — Automation', {
      body: await page.screenshot({ fullPage: true }),
      contentType: 'image/png',
    });
    return article;
  });

  await test.step("Verify Oliver Evans's 1785 flour mill was the first fully automated industrial process", async () => {
    const paragraph = await article.millFactParagraph();
    await testInfo.attach("Oliver Evans's flour mill — 1785", {
      body: await paragraph.screenshot(),
      contentType: 'image/png',
    });
  });
});
