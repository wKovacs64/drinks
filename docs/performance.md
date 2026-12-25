# Performance Budgets

The `🚦 Lighthouse` CI job runs Lighthouse CI against the production server. It fails when a public
page exceeds its layout shift or script budget and only warns on timing budgets, which vary between
identical builds on CI runners. It runs on every branch except `main`, so lab variance cannot block a
deploy. CI audits each page once, because the enforced metrics barely vary between runs. Run it locally
with:

```sh
pnpm exec playwright install chromium --no-shell
pnpm perf
```

`pnpm perf` builds the app, starts `server.ts` with `NODE_ENV=production`, `.env.test` values, and
an in-memory database seeded with the test Drinks, then audits `/`, `/test-margarita`, `/search`,
and `/search?q=citrus` three times each with Lighthouse's default mobile emulation in Playwright's
Chromium. Assertions use the median run, so compare timings from local runs, not CI's single audit.
Reports are written to `.lighthouseci/reports`; CI audits the gallery and search pages on separate
runners and uploads a `lighthouse-reports-*` artifact from each.

| Metric                                  | Budget                        | Level |
| --------------------------------------- | ----------------------------- | ----- |
| Largest Contentful Paint                | 2500 ms                       | warn  |
| Total Blocking Time (lab proxy for INP) | 200 ms                        | warn  |
| Cumulative Layout Shift                 | 0.05                          | error |
| Server response time (TTFB)             | 200 ms                        | warn  |
| Script bytes, uncompressed              | 180 KiB; 220 KiB on `/search` | error |
| Performance score                       | 90                            | warn  |

The `Source Sans 3 Fallback` metric overrides in `app/assets/app.css` come from
[fontpie](https://github.com/pixel-point/fontpie) and keep the web font swap from shifting layout.
Regenerate them with fontpie when the font changes.

The lab setup differs from production: seeded Drinks use a same-origin JPEG rather than ImageKit, so
pages render no AVIF/WebP sources, responsive candidates, or image preloads, and the server sends
uncompressed responses because production leaves compression to Fastly and Fly Proxy. Treat the
numbers as regression guards, not field predictions. Budgets live in
[`test/lighthouse/lighthouserc.js`](../test/lighthouse/lighthouserc.js).
