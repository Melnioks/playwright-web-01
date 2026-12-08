# WEB-01 — Google search and Wikipedia fact check

[Exercise 2 · Data Handling in APIs](https://github.com/Melnioks/sqli-exercise-2-petstore-api) | [Exercise 3 · Working with AI](https://github.com/Melnioks/sqli-exercise-2-petstore-api/tree/main/ai)

Search Google for `automation`, open the English Wikipedia article **Automation** and verify the year of the first fully automated industrial process.

## Run offline

Use Node.js 20 or later and npm in a POSIX shell. Run these commands from the repository root. On a fresh Linux runner, run `npx playwright install-deps chromium` after `npm ci` to install system libraries.

```sh
npm ci
npm run install:chromium
npm run typecheck
npm run test:local
```

`npm run test:local` sets `WEB_01_LOCAL=1` and runs Chromium offline and headless. It covers same-tab and new-tab navigation, invalid search terms and variations of the historical claim. Set `WEB_01_HEADLESS=0` to watch the run.

## Run live

After setup, run `npm run test:live` to use Google and Wikipedia in a visible Chromium window. Set `WEB_01_HEADLESS=1` for an unattended headless run.

## Reports

Run `npx playwright show-report playwright-report/local` or `npx playwright show-report playwright-report/live`. On failure, open the screenshot and trace to inspect the last page and the actions that led to it.

## Design

- Google and Wikipedia page objects isolate each site’s selectors and waits.
- A fixture lets offline and live runs share the same user journey.
- `playwright.config.ts` keeps browser settings, URLs and timeouts out of the test.
- The HTML report pairs the full article with the paragraph that supports the year.

## What the test verifies

**Why 1785?** [Wikipedia’s Automation article](https://en.wikipedia.org/wiki/Automation#Industrial_Revolution_in_Western_Europe) links 1785 to Oliver Evans’s flour mill and the first fully automated industrial process. The nearby 1771 date belongs to Arkwright’s spinning mill. A pure TypeScript function checks that the year, inventor, mill and claim occur in the same clause. Its tests cover rewording and conflicting dates. A substantial rewrite may need review.

**Mock coverage.** The test checks the outgoing request. The mock independently requires exactly one `q=automation` and places ads and similar titles before the correct result. The mocks cannot detect changes in live search results, page markup or redirects.

## CAPTCHA and CI
- Fail on CAPTCHA by default. `WEB_01_KEEP_BLOCK_PAGE=1` keeps the tab open.
- `WEB_01_MANUAL_CAPTCHA=1 npm run test:live` allows 120 seconds to solve it.
- [CI](.github/workflows/playwright.yml) runs `typecheck` and `test:local` on PRs and pushes to `main`.
- GitHub saves `playwright-report` for 14 days, even when tests fail.
