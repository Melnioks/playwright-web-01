# WEB-01 — Google search and Wikipedia fact check

This Playwright test searches for `automation` on Google, opens the English Wikipedia article **Automation**, and verifies a fact about Oliver Evans's flour mill. On success, the test attaches a screenshot of the relevant paragraph.

## Test structure

- The page object in `tests/web-01-page.ts` encapsulates locators and browser actions.
- The specification in `tests/automation.spec.ts` keeps the expected fact about the mill next to its assertion.

## Run locally

Use Node.js 20 or later and npm. Run these commands from the project root.

```sh
npm ci --cache .cache/npm
npm run install:chromium
npm run test:local
```

Open `playwright-report/local/index.html` to find the paragraph screenshot in the WEB-01 attachments.

`npm run test:local` sets `WEB_01_LOCAL=1`. The Playwright configuration enables `mockData` so the test uses local search results and a saved copy of the article.

## CI and Google blocks

- On a Linux runner with `xauth`, install dependencies with `npm ci && PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install --with-deps --no-shell chromium`.
- Run WEB-01 against mock responses with `xvfb-run -a npm run test:local` and save `playwright-report/local/` as a CI artifact.
- Run the live Google test separately. If Google shows a CAPTCHA, record the block and end the standard run without bypassing the challenge or retrying.

## Live run with manual CAPTCHA completion

```sh
PLAYWRIGHT_BROWSERS_PATH=0 WEB_01_MANUAL_CAPTCHA=1 npx playwright test tests/automation.spec.ts
```

If Google shows a CAPTCHA, complete it in the Chromium window within 120 seconds. The same test run resumes after Google clears the challenge.

## Verification results

- **Local run.** The Chromium test uses mock responses to verify link selection through `/goto`, the article URL and heading, and the 1785 claim.
- **Local negative control.** The assertion failed when the mill paragraph said 1786 and another paragraph still mentioned 1785.
- **Live run.** A run opened Wikipedia from live Google results and verified the fact. The same run resumed after manual CAPTCHA completion. Google results may vary between runs.
