import { expect, type Page } from '@playwright/test';

export const googleBlockMessage = 'Google blocked the request';

async function isBlocked(page: Page) {
  const captcha = page.locator('form#captcha-form, iframe[src*="/recaptcha/"][title*="reCAPTCHA" i]');
  const warning = page.getByText(/unusual traffic from your computer network|tráfico inusual procedente de tu red/i);
  return /^\/sorry(?:\/|$)/.test(new URL(page.url()).pathname)
    || await captcha.or(warning).filter({ visible: true }).first().isVisible();
}

export function googlePage(page: Page, captchaWaitMs: number) {
  const searchBox = page.locator('textarea[name="q"], input[name="q"]').filter({ visible: true }).first();
  const rejectCookies = page.getByRole('button', {
    name: /^(Reject all|Rechazar todo|Rebutja-ho tot|Отклонить все)$/i,
  }).first();
  const consentNotice = page.getByRole('heading', {
    name: /Before you continue to Google|Antes de (ir a Google|continuar.*Google)|Abans d'anar a Google|Прежде чем перейти к Google/i,
  }).first();
  const organicLinks = page.locator([
    ':is(#rso, main, [role="main"]) a[href]',
    ':not(#tads *, #bottomads *, [data-text-ad] *, [data-ad-slot] *)',
    ':not([data-text-ad], [data-ad-slot])',
    ':not([href*="googleadservices.com"], [href*="doubleclick.net"], [href*="/aclk"])',
    ':not(nav *, [role="navigation"] *)',
  ].join('')).filter({ has: page.getByRole('heading', { level: 3 }), visible: true });

  // A manual challenge has its own budget, shared across all steps.
  async function handleBlock(blocked: Page) {
    if (captchaWaitMs <= 0) throw new Error(googleBlockMessage);
    console.log('Complete the CAPTCHA in Chromium to resume the test.');
    const start = performance.now();
    await expect.poll(() => isBlocked(blocked), {
      message: `${googleBlockMessage}. Timed out waiting for manual CAPTCHA completion`,
      timeout: captchaWaitMs,
    }).toBe(false);
    captchaWaitMs -= Math.ceil(performance.now() - start);
  }

  async function waitForState(ready: () => Promise<boolean> | boolean, message: string, pages = [page]) {
    while (true) {
      let blocked: Page | undefined;
      await expect.poll(async () => {
        for (const candidate of pages) {
          if (!candidate.isClosed() && await isBlocked(candidate)) {
            blocked = candidate;
            return true;
          }
        }
        return ready();
      }, { message }).toBe(true);
      if (!blocked) return;
      await handleBlock(blocked);
    }
  }

  async function wikipediaLink(articleURL: string, title: string) {
    // Parse redirect destinations, so a prefix such as Automation_(video_game) cannot match.
    const selectors = await organicLinks.evaluateAll((links, expected) => {
      const article = new URL(expected);
      return links.flatMap(link => {
        const href = link.getAttribute('href') ?? '';
        const url = URL.parse(href, link.baseURI);
        if (!url) return [];
        const target = url.origin === location.origin && url.pathname === '/url'
          ? URL.parse(url.searchParams.get('url') ?? url.searchParams.get('q') ?? '')
          : url;
        return target?.origin === article.origin && target.pathname === article.pathname
          ? [`a[href=${CSS.escape(href)}]`] : [];
      });
    }, articleURL);

    // Google's opaque /goto links expose the destination in the accessible label.
    const host = new URL(articleURL).hostname.replaceAll('.', '\\.');
    const label = new RegExp(`(?:^|\\s)(?:https?://)?${host}(?=$|[\\s/›])`, 'i');
    const viaGoto = page.locator(`a:is([href^="/goto?"], [href^="${new URL(page.url()).origin}/goto?"])`)
      .and(page.getByRole('link', { name: label }))
      .filter({ has: page.getByRole('heading', { level: 3, name: title, exact: true }) });
    const matches = selectors.length ? page.locator(selectors.join(', ')).or(viaGoto) : viaGoto;
    return organicLinks.and(matches).first();
  }

  return {
    async open() {
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      const ready = async () => await searchBox.isVisible() && !(await consentNotice.isVisible());
      await waitForState(async () => await rejectCookies.isVisible() || await ready(),
        'Expected the search box or cookie consent options');
      if (await rejectCookies.isVisible()) {
        await rejectCookies.click();
        await waitForState(async () => !(await rejectCookies.isVisible()) && await ready(),
          'Expected the search box after rejecting cookies');
      }
    },

    async searchFor(query: string) {
      if (await isBlocked(page)) await handleBlock(page);
      await searchBox.fill(query);
      if (await isBlocked(page)) await handleBlock(page);
      const origin = new URL(page.url()).origin;
      const [response] = await Promise.all([
        page.waitForResponse(response => {
          const url = new URL(response.url());
          const request = response.request();
          return url.origin === origin && url.pathname === '/search'
            && request.isNavigationRequest() && request.frame() === page.mainFrame();
        }),
        searchBox.press('Enter'),
      ]);
      const actual = new URL(response.request().url()).searchParams.getAll('q');
      expect(actual, 'Query sent to Google').toEqual([query]);
      if (response.status() >= 400 && !(await isBlocked(page))) {
        throw new Error(`Search rejected q=${JSON.stringify(actual)} (HTTP ${response.status()})`);
      }

      await waitForState(async () => await organicLinks.first().isVisible()
        && await searchBox.isVisible() && await searchBox.inputValue() === query,
        'Expected the submitted query and organic results');
    },

    async openWikipediaResult(articleURL: string, title: string) {
      await waitForState(async () => (await wikipediaLink(articleURL, title)).isVisible(),
        `Expected an organic result for ${articleURL}`);
      const link = await wikipediaLink(articleURL, title);
      const expected = new URL(articleURL);
      const candidates = [page];
      const onPopup = (popup: Page) => candidates.push(popup);
      const isArticle = (candidate: Page) => {
        const url = new URL(candidate.url());
        return !candidate.isClosed() && url.origin === expected.origin && url.pathname === expected.pathname;
      };

      page.on('popup', onPopup);
      try {
        await link.click();
        await waitForState(() => candidates.some(isArticle), `Expected navigation to ${articleURL}`, candidates);
        const article = candidates.find(isArticle);
        if (!article) throw new Error('The Wikipedia tab closed or navigated away');
        return article;
      } finally {
        page.off('popup', onPopup);
      }
    },
  };
}
