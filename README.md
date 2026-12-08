# WEB-01 — Google search and Wikipedia fact check

[Exercise 2 · Data Handling in APIs](https://github.com/Melnioks/sqli-exercise-2-petstore-api) | [Exercise 3 · Working with AI](https://github.com/Melnioks/sqli-exercise-2-petstore-api/tree/main/ai)

Search Google for `automation`, follow the organic result for English Wikipedia’s **Automation** article and verify the year of the first fully automated industrial process.

## Run

Use Node.js 20 or later and npm. Run these commands from the repository root in a POSIX shell.

```sh
npm ci
npm run install:chromium
npm run typecheck
npm run test:local
```

- `npm run test:local` sets `WEB_01_LOCAL=1`. It runs the scenario in headless Chromium with both same-tab and new-tab navigation, plus regression checks for the search mock and the historical claim.
- `npm run test:live` opens Chromium and uses the public sites. Set `WEB_01_HEADLESS=1` for a headless run or `WEB_01_HEADLESS=0` to watch a local run.

Run `npx playwright show-report playwright-report/local` or `npx playwright show-report playwright-report/live`. A successful scenario attaches the full article and the verified paragraph. Failures retain a screenshot and a trace. Serving the report lets the browser load the trace and error details.

## Design

Separate Google and Wikipedia page objects keep each site’s selectors and waits out of the user journey. A Playwright fixture installs mocks so the same scenario runs locally and live. The fact matcher is a pure TypeScript function so wording and date edge cases run without a browser. `playwright.config.ts` centralises the browser, URLs, timeouts, run modes and reporting.

**Why 1785?** [Wikipedia’s Automation article](https://en.wikipedia.org/wiki/Automation#Industrial_Revolution_in_Western_Europe) attributes the first fully automated industrial process to Oliver Evans’s flour mill in 1785. The nearby 1771 date refers to Arkwright’s spinning mill. The matcher accepts changes in wording and word order, but requires one unambiguous year, the mill, its inventor and the claim in the same clause. A substantial rewrite may require review.

**What the mocks cover.** The browser runs offline against synthetic pages. The test checks the outgoing request. Independently, the mock serves results only for a single `q=automation`. Ads and similar titles precede the target. These fixtures exercise the search and article checks without depending on live rankings, markup or network availability. Only a live run can confirm the current integration.

## CAPTCHA and CI
- By default, a challenge fails the run immediately. Never bypass it or retry automatically.
- For manual completion, run `WEB_01_MANUAL_CAPTCHA=1 npm run test:live`. The same run can resume within 120 seconds.
- `WEB_01_KEEP_BLOCK_PAGE=1` keeps a blocked tab open for inspection until closure or teardown timeout.
- On Linux, run `npm ci && PLAYWRIGHT_BROWSERS_PATH=0 npx playwright install --with-deps --no-shell chromium && npm run typecheck && npm run test:local`. Archive `playwright-report/local/` even on failure.
