import { join } from 'node:path';
import type { BrowserContext } from '@playwright/test';

export const localSearchOrigin = 'http://web-01.test';

function searchForm(query = '') {
  const value = query.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

  return `
    <form action="/search" method="get">
      <label for="query">Search</label>
      <input id="query" name="q" type="search" value="${value}">
      <button type="submit">Search</button>
    </form>`;
}

export async function serveLocalSearch(
  context: BrowserContext,
  article: { title: string; url: string },
) {
  await context.route('**/*', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const routeTarget = url.origin === localSearchOrigin ? url.pathname : url.href;

    let content: string;
    switch (`${request.method()} ${routeTarget}`) {
      case 'GET /':
        content = `
          <h1>Before you continue to Google</h1>
          <form action="/consent/reject" method="post">
            <button type="submit">Reject all</button>
          </form>`;
        break;
      case 'POST /consent/reject':
        content = searchForm();
        break;
      case 'GET /search':
        content = `
          ${searchForm(url.searchParams.get('q') ?? '')}
          <main id="rso">
            <section data-text-ad>
              <a href="/goto?url=sponsored">
                <h3>Automation</h3><span>Wikipedia https://en.wikipedia.org › wiki</span>
              </a>
            </section>
            <a href="/goto?url=spanish-article">
              <h3>Automation</h3><span>Wikipedia https://es.wikipedia.org › wiki</span>
            </a>
            <a href="/goto?url=video-game">
              <h3>Automation (video game)</h3><span>Wikipedia https://en.wikipedia.org › wiki</span>
            </a>
            <a href="/url?q=https://en.wikipedia.org/wiki/Automation_(video_game)">
              <h3>Automation (video game)</h3><span>Wikipedia https://en.wikipedia.org › wiki</span>
            </a>
            <a href="/goto?url=english-article">
              <h3>Automation</h3><span>Wikipedia https://en.wikipedia.org › wiki</span>
            </a>
          </main>`;
        break;
      case 'GET /goto':
        if (url.searchParams.get('url') !== 'english-article') {
          await route.abort();
          return;
        }
        content = `<script>location.replace(${JSON.stringify(article.url)})</script>`;
        break;
      case `GET ${article.url}`:
        await route.fulfill({ path: join(__dirname, 'fixtures', 'automation.html') });
        return;
      default:
        await route.abort();
        return;
    }

    await route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: `<!doctype html><html lang="en"><title>WEB-01 test page</title><body>${content}</body></html>`,
    });
  });
}
