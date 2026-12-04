import { expect } from '@playwright/test';
import { localSearchOrigin, serveLocalSearch } from './local-search';
import { googleBlockMessage, web01Page } from './web-01-page';
import { test } from './web-01-test';

const query = 'automation';
const article = {
  title: 'Automation',
  url: 'https://en.wikipedia.org/wiki/Automation',
};
const millFact = /\bflour\s+mill\s+was\s+developed\s+by\s+Oliver\s+Evans\s+in\s+1785,\s+(?:making\s+it|becoming)\s+the\s+first\s+(?:completely|fully)\s+automated\s+industrial\s+process\b/i;

test.afterEach(async ({ page, keepBlockedPage }, testInfo) => {
  if (keepBlockedPage && testInfo.error?.message?.includes(googleBlockMessage) && !page.isClosed()) {
    console.log('WEB-01: Google blocked the request. The Chromium window will stay open.');
    await page.waitForEvent('close', { timeout: 0 });
  }
});

test('WEB-01 — Google search and Wikipedia fact check', async ({ page, mockData, captchaWaitMs }, testInfo) => {
  if (mockData) {
    await serveLocalSearch(page.context(), article);
  }
  const search = web01Page(page, captchaWaitMs);

  async function waitForSearchState(isReady: () => Promise<boolean>, message: string, timeout?: number) {
    // Keep the manual CAPTCHA wait outside each short assertion timeout.
    while (true) {
      let blocked = false;
      await expect.poll(async () => {
        blocked = await search.isGoogleBlocked();
        return blocked || await isReady();
      }, { message, timeout }).toBe(true);
      if (!blocked) {
        return;
      }
      await search.checkForGoogleBlock();
    }
  }

  await test.step('Open Google and handle cookie consent', async () => {
    await search.open(mockData ? localSearchOrigin : 'https://www.google.com');
    await waitForSearchState(
      async () => await search.rejectCookies.isVisible()
        || (await search.searchBox.isVisible() && !(await search.consentNotice.isVisible())),
      'Expected the search box or the cookie rejection button',
    );

    if (await search.rejectCookies.isVisible()) {
      await search.rejectCookies.click();
      await waitForSearchState(
        async () => await search.searchBox.isVisible()
          && !(await search.rejectCookies.isVisible()) && !(await search.consentNotice.isVisible()),
        'Expected an available search box after rejecting cookies',
      );
    }
  });

  await test.step('Submit the query and verify organic search results', async () => {
    await search.submitQuery(query);
    await waitForSearchState(
      async () => await search.displayedQuery() === query && await search.organicLinks.first().isVisible(),
      'Expected the submitted query and an organic result with a heading',
      15_000,
    );
  });

  await test.step('Open the Automation article from the search results', async () => {
    const findWikipediaLink = () => search.wikipediaLink(article.url, article.title);
    await waitForSearchState(
      async () => {
        const link = await findWikipediaLink();
        return link.isVisible();
      },
      'Expected a link to the Automation article on English Wikipedia in the organic results',
    );
    const wikipediaLink = await findWikipediaLink();
    await wikipediaLink.click();
    await waitForSearchState(async () => {
      const url = new URL(page.url());
      return `${url.origin}${url.pathname}` === article.url;
    }, 'Expected the URL of the Automation article on English Wikipedia');
    await expect(search.articleHeading(article.title)).toBeVisible();
  });

  await test.step("Verify the historical fact about Oliver Evans's flour mill", async () => {
    await expect(search.millParagraph,
      "Expected the paragraph to identify Oliver Evans's 1785 flour mill as the first fully automated industrial process",
    ).toHaveText(millFact, { useInnerText: true });
    await testInfo.attach("Paragraph about Oliver Evans's flour mill", {
      body: await search.millParagraph.screenshot(),
      contentType: 'image/png',
    });
  });
});
