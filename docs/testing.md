# Test Harness

Install the test browser once:

```sh
pnpm exec playwright install chromium --only-shell
```

Import `test/setup.ts` in new suites, directly or through a harness helper, so migrations and MSW's
lifecycle run in the test worker. MSW intercepts worker requests; use browser request interception for
browser-originated network fixtures.

`startSeededApp` in `test/seeded-app.ts` resets and seeds the database, purges the search cache,
serves the real router over HTTP, and optionally returns an Admin session cookie. Browser tests get a
page on it from `createBrowserPage` in `test/e2e.ts`; tests that need no browser request its
`baseUrl` directly, as `test/mcp.test.ts` does, and register its `close` with `testContext.after`.

Test files run in up to four forked workers with separate in-memory SQLite databases and MSW
handlers. Each E2E file also gets its own browser. Tests within a file run sequentially so database
resets remain isolated. Files start in the order `test.files` lists them in `remix.json`, so the
slowest E2E files come first and no worker is left running one alone at the end. Use
`pnpm test --concurrency 1` when debugging a single worker.

The in-process test server sends uncompressed responses and builds no source maps; together
those take about a third of the suite's CPU time. Access logging is disabled in test mode. Tests that deliberately cause errors capture and assert
their expected `console.error` calls with `testContext.mock.method`, which restores the logger after
each test. Keep unexpected errors visible. `test/production-compression.test.ts` covers compression by
starting a server with `NODE_ENV=production`.

Wait for `document.documentElement.dataset.remixReady === "true"` before using hydrated controls.
Call `freezeClock` from `test/e2e.ts` before navigating when a test reads or drives a timer, such as a
toast's expiry; then only `page.clock.runFor` advances page time. Playwright's `clock.install` alone
keeps following real time, so a slow run can outlast the timer.

Performance budgets have their own harness; see [performance budgets](performance.md).
