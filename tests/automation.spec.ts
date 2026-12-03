import { expect, test } from '@playwright/test';
import { localSearchOrigin, serveLocalSearch } from './local-search';
import { googleBlockMessage, web01Page } from './web-01-page';

const query = 'automation';
const article = {
  title: 'Automation',
  url: 'https://en.wikipedia.org/wiki/Automation',
};
const millFact = /\bflour\s+mill\s+was\s+developed\s+by\s+Oliver\s+Evans\s+in\s+1785,\s+(?:making\s+it|becoming)\s+the\s+first\s+(?:completely|fully)\s+automated\s+industrial\s+process\b/i;

if (process.env.WEB_01_KEEP_BLOCK_PAGE === '1') {
  test.afterEach(async ({ page }, testInfo) => {
    if (testInfo.error?.message?.includes(googleBlockMessage) && !page.isClosed()) {
      console.log('WEB-01: заблокировано Google. Окно Chromium оставлено открытым.');
      await page.waitForEvent('close', { timeout: 0 });
    }
  });
}

test('WEB-01 — поиск Google и проверка факта в Wikipedia', async ({ page }, testInfo) => {
  const localRun = process.env.WEB_01_LOCAL === '1';
  if (localRun) {
    await serveLocalSearch(page.context(), article);
  }
  const search = web01Page(page);

  await test.step('Открыть Google и обработать согласие на cookies', async () => {
    await search.open(localRun ? localSearchOrigin : 'https://www.google.com');
    await expect.poll(async () => {
      await search.checkForGoogleBlock();
      return await search.rejectCookies.isVisible()
        || (await search.searchBox.isVisible() && !(await search.consentNotice.isVisible()));
    }, { message: 'Ожидалось поле поиска или кнопка отказа от cookies' }).toBe(true);

    if (await search.rejectCookies.isVisible()) {
      await search.rejectCookies.click();
      await expect.poll(async () => {
        await search.checkForGoogleBlock();
        return await search.searchBox.isVisible()
          && !(await search.rejectCookies.isVisible())
          && !(await search.consentNotice.isVisible());
      }, { message: 'После отказа от cookies ожидалось доступное поле поиска' }).toBe(true);
    }
  });

  await test.step('Отправить запрос и проверить обычную выдачу', async () => {
    await search.submitQuery(query);
    await expect.poll(async () => {
      await search.checkForGoogleBlock();
      return {
        displayedQuery: await search.displayedQuery(),
        hasOrganicLink: await search.organicLinks.first().isVisible(),
      };
    }, {
      message: 'В выдаче ожидались введённый запрос и обычная ссылка с заголовком',
      timeout: 15_000,
    }).toEqual({ displayedQuery: query, hasOrganicLink: true });
  });

  await test.step('Открыть статью Automation по ссылке из выдачи', async () => {
    const wikipediaLink = search.wikipediaLink(article.url, article.title);
    await expect.poll(async () => {
      await search.checkForGoogleBlock();
      return await wikipediaLink.isVisible();
    }, { message: 'В обычной выдаче не найдена ссылка на английскую статью Wikipedia Automation' })
      .toBe(true);
    await wikipediaLink.click();
    await search.checkForGoogleBlock();
    await expect(page, 'Ожидался адрес статьи Automation в Wikipedia')
      .toHaveURL((url) => `${url.origin}${url.pathname}` === article.url);
    await expect(search.articleHeading(article.title)).toBeVisible();
  });

  await test.step('Проверить исторический факт о мельнице Оливера Эванса', async () => {
    await expect(search.millParagraph,
      'Абзац должен связывать 1785 год с мельницей Оливера Эванса как первым полностью автоматизированным промышленным процессом',
    ).toHaveText(millFact, { useInnerText: true });
    await testInfo.attach('Абзац о мельнице Оливера Эванса', {
      body: await search.millParagraph.screenshot(),
      contentType: 'image/png',
    });
  });
});
