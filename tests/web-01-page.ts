import type { Page } from '@playwright/test';

export const googleBlockMessage = 'заблокировано Google';

const googleGotoLink = 'a:is([href^="/goto?"], [href^="https://www.google.com/goto?"])';

export function web01Page(page: Page) {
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

  async function checkForGoogleBlock() {
    const onSorryPage = /^\/sorry(?:\/|$)/.test(new URL(page.url()).pathname);
    if (onSorryPage || await captcha.isVisible() || await unusualTraffic.isVisible()) {
      throw new Error(googleBlockMessage);
    }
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

    wikipediaLink(articleUrl: string, title: string) {
      const linksWithDestination = page.locator([
        `a[href="${articleUrl}"]`,
        `a[href^="${articleUrl}?"]`,
        `a[href^="/url?"][href*="=${articleUrl}"]`,
        `a[href^="/url?"][href*="=${encodeURIComponent(articleUrl)}"]`,
      ].join(', '));
      const wikipediaGotoLinks = page.locator(googleGotoLink)
        .and(page.getByRole('link', { name: /(?:^|\s)(?:https?:\/\/)?en\.wikipedia\.org(?=$|[\s/›])/i }))
        .filter({ has: page.getByRole('heading', { level: 3, name: title, exact: true }) });

      return organicLinks.and(linksWithDestination.or(wikipediaGotoLinks)).first();
    },

    articleHeading(title: string) {
      return page.getByRole('heading', { level: 1, name: title, exact: true });
    },
  };
}
