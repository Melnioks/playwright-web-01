import { expect, type Page } from '@playwright/test';

export const googleBlockMessage = 'Google blocked the request';

const googleGotoLink = 'a:is([href^="/goto?"], [href^="https://www.google.com/goto?"])';

export function web01Page(page: Page, captchaWaitMs = 0) {
  let remainingCaptchaWaitMs = captchaWaitMs;
  const searchBox = page
    .locator('textarea[name="q"], input[name="q"]')
    .filter({ visible: true })
    .first();
  const captcha = page
    .locator('form#captcha-form, iframe[src*="/recaptcha/"][title*="reCAPTCHA" i]')
    .filter({ visible: true })
    .first();
  const unusualTraffic = page
    .getByText(/unusual traffic from your computer network|tráfico inusual procedente de tu red/i)
    .filter({ visible: true })
    .first();
  const organicLinks = page
    .locator([
      '#rso a:is([href^="https://"], [href^="http://"], [href^="/url?"])',
      `:is(#rso, main, [role="main"]) ${googleGotoLink}`,
    ].join(', '))
    .and(page.locator([
      'a',
      ':not(#tads *, #bottomads *, [data-text-ad] *, [data-ad-slot] *)',
      ':not([data-text-ad], [data-ad-slot])',
      ':not([href*="googleadservices.com"], [href*="doubleclick.net"], [href*="/aclk"])',
      ':not(nav *, [role="navigation"] *)',
    ].join('')))
    .filter({ has: page.getByRole('heading', { level: 3 }), visible: true });

  async function isGoogleBlocked() {
    const onSorryPage = /^\/sorry(?:\/|$)/.test(new URL(page.url()).pathname);
    return onSorryPage || await captcha.isVisible() || await unusualTraffic.isVisible();
  }

  async function checkForGoogleBlock() {
    if (!(await isGoogleBlocked())) {
      return;
    }
    if (remainingCaptchaWaitMs <= 0) {
      throw new Error(googleBlockMessage);
    }

    console.log('WEB-01: Complete the CAPTCHA in Chromium. The test will resume after Google clears the challenge.');
    const startedAt = performance.now();
    await expect.poll(isGoogleBlocked, {
      message: `WEB-01: ${googleBlockMessage}. Timed out waiting for manual CAPTCHA completion`,
      timeout: remainingCaptchaWaitMs,
    }).toBe(false);
    remainingCaptchaWaitMs -= Math.ceil(performance.now() - startedAt);
  }

  return {
    searchBox,
    organicLinks,
    rejectCookies: page.getByRole('button', {
      name: /^(Reject all|Rechazar todo|Rebutja-ho tot|Отклонить все)$/i,
    }).first(),
    consentNotice: page.getByRole('heading', {
      name: /Before you continue to Google|Antes de (ir a Google|continuar.*Google)|Abans d'anar a Google|Прежде чем перейти к Google/i,
    }).first(),
    millParagraph: page.getByRole('main').locator('p')
      .filter({ hasText: /\bflour\s+mill\b[^.!?]*\bOliver\s+Evans\b/i, visible: true })
      .first(),
    checkForGoogleBlock,
    isGoogleBlocked,

    open(url: string) {
      return page.goto(url, { waitUntil: 'domcontentloaded' });
    },

    async submitQuery(query: string) {
      await checkForGoogleBlock();
      await searchBox.fill(query);
      await checkForGoogleBlock();
      await searchBox.press('Enter');
    },

    displayedQuery() {
      return searchBox.evaluateAll((fields) => {
        const field = fields[0] as HTMLInputElement | HTMLTextAreaElement | undefined;
        return field?.value ?? null;
      });
    },

    async wikipediaLink(articleUrl: string, title: string) {
      const exactLinkSelectors = await organicLinks.evaluateAll((links, expectedUrl) => {
        const article = new URL(expectedUrl);

        return links.flatMap((link) => {
          const href = link.getAttribute('href') ?? '';
          const url = URL.parse(href, link.baseURI);
          if (!url) {
            return [];
          }

          const isGoogleRedirect = url.pathname === '/url'
            && (url.origin === location.origin || url.origin === 'https://www.google.com');
          const target = isGoogleRedirect
            ? URL.parse(url.searchParams.get('url') ?? url.searchParams.get('q') ?? '')
            : url;

          return target?.origin === article.origin && target.pathname === article.pathname
            ? [`a[href=${CSS.escape(href)}]`]
            : [];
        });
      }, articleUrl);
      const wikipediaGotoLinks = page.locator(googleGotoLink)
        .and(page.getByRole('link', { name: /(?:^|\s)(?:https?:\/\/)?en\.wikipedia\.org(?=$|[\s/›])/i }))
        .filter({ has: page.getByRole('heading', { level: 3, name: title, exact: true }) });

      const wikipediaLinks = exactLinkSelectors.length > 0
        ? page.locator(exactLinkSelectors.join(', ')).or(wikipediaGotoLinks)
        : wikipediaGotoLinks;
      return organicLinks.and(wikipediaLinks).first();
    },

    articleHeading(title: string) {
      return page.getByRole('heading', { level: 1, name: title, exact: true });
    },
  };
}
