# CasePacket public landing SEO test report

Validated locally on 3 December 2026 IST with Node 24.22.1 and an isolated Chrome session. The live checks measured the existing deployment. All implementation checks used local builds.

## 1. Build

- `npm run typecheck` and `npm run format:check` passed. The project has no separate lint script.
- `npm test` passed 78 tests, including sitemap generation, indexing settings and mocked early-access requests.
- The production Node and Netlify presets built successfully. Both report Nuxt's pre-existing Vue subpath dependency warning. The prerenders and the packaged local Node HTTP checks passed.
- `npm run generate && npm run verify` passed for production and a Netlify preview configuration. The preview used `INDEXABLE=true` to confirm an inherited positive flag cannot make the preview indexable.

## 2. Technical SEO

- Node and static HTTP checks each found ten canonical URLs responding to GET and HEAD with 200. All 19 registered alias URLs returned 301 with the query string preserved. A missing URL returned 404 with a noindex directive.
- Production robots and sitemap served successfully. The sitemap listed only the ten canonical public URLs. Preview artifacts had an empty sitemap, a crawl block, a noindex meta tag and X-Robots-Tag.
- The static verifier checked one canonical and robots tag per page, unique titles and descriptions, Open Graph and Twitter metadata, JSON-LD and inline script CSP hashes. The branded JPEG measured 1200 × 630.
- The Netlify build includes explicit index alias rules and enables Pretty URLs. Edge behavior for these changes remains to be verified on a deployed preview.

## 3. Pages

- The homepage and six feature pages rendered with one H1. All six included SSR FAQs, breadcrumb markup and schema, related links, a working example destination and the homepage signup link. The static verifier checked these links and their target IDs.
- Browser checks covered the mobile menu, theme switching, the export preview and Escape dismissal. Following a feature link updated the URL, canonical, title and H1. The feature CTA reached the homepage early-access section.
- Chrome checked all seven marketing routes at 390 px. Each page fit the viewport without horizontal overflow. The desktop homepage and feature layout were checked at 1440 px.

## 4. Performance

Chrome DevTools lab traces compared local production Node responses. The desktop viewport was 1440 × 900 with unthrottled networking and CPU. The mobile viewport was 390 × 844 with Fast 4G and 4× CPU throttling.

| Homepage measure | Baseline | Final |
| --- | ---: | ---: |
| Desktop LCP, reload trace with cached assets | 52 ms | 56 ms |
| Mobile LCP, fresh isolated browser context | 686 ms | 693 ms |
| Desktop and mobile CLS | 0.00 | 0.00 |
| Initial JavaScript linked in the head, gzip | 160,760 B | 162,291 B |
| Initial CSS linked in the head, gzip | 16,906 B | 17,038 B |
| Whole-app JavaScript, gzip | 257,052 B | 263,224 B |
| Whole-app CSS, gzip | 26,470 B | 26,602 B |

The cold mobile traces had matching 166 ms TTFB and showed no material LCP improvement. Event Timing at 4× CPU slowdown measured 56 ms for the theme toggle and 64 ms for the mobile menu. These scripted interaction samples cannot establish real-user INP.

Asset totals exclude speculative prefetches from the initial page counts. The added pages increased aggregate JavaScript. The delivery changes removed one render-blocking theme request and added public asset cache lifetimes. The production verifier checks per-page initial JS and CSS ceilings.

## 5. Regression

- The privacy, terms and refund routes returned 200 and passed policy metadata and content assertions. The account signup route still returned 200 with the existing signup UI and noindex. Admin flows were outside the requested scope.
- The existing early-access availability endpoint passed HTTP checks. Automated cases covered valid, invalid, honeypot and downstream error responses with mocked network requests. A browser test with a stubbed endpoint submitted synthetic input, displayed the confirmation and moved focus to its status message. A live registration and Google Sheets write were outside this validation.
- The static export and full production builds were rerun after the final code changes. No live deployment was performed.

## Deployment verification

1. Deploy the reviewed Netlify build to a preview. Check noindex headers and metadata, the empty sitemap and representative 301 and 404 responses at the edge.
2. After the production deployment, fetch the homepage, feature pages, robots and sitemap and verify their canonical URLs and statuses. Inspect several URLs and submit the sitemap in Google Search Console if access is available.
3. Measure the deployed pages with PageSpeed Insights or CrUX when field data becomes available. Use the 75th percentile LCP, INP and CLS to evaluate the requested targets. Google Search Console, deployed performance of the updated pages, and real-user Core Web Vitals remain unverified.
