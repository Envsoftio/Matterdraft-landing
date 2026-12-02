# CasePacket public landing SEO audit

The review covered the public marketing site in `matterdraft_nuxt`. The policy and account signup routes were included in regression checks. Admin and account application code was outside the SEO scope.

| Area | Confirmed baseline | Implementation |
| --- | --- | --- |
| Rendering | Nuxt 4 SSR and build-time prerendering already covered the homepage and three policies. The product walkthrough and FAQs were present in the initial HTML. | Kept SSR and prerendered six feature pages using the existing public page conventions. |
| Discovery | Live robots and sitemap returned 200. The sitemap contained the homepage and three policies. The six requested product topics were covered by product sections, with no dedicated routes in the route tree. The live court-bundle route returned 404. | One public page inventory drives registration, prerendering and sitemap generation. Feature pages link back to the existing examples and registration. |
| Duplicate paths | Live `/index.html` returned the same homepage with 200. Live `/privacy` already redirected. The baseline Node build accepted slash variants and explicit `index.html` aliases. | Added redirects for registered page aliases only. Kept trailing slash canonical URLs and configured Netlify Pretty URLs. |
| Metadata | The homepage and policies already had one canonical, robots metadata, Open Graph and Twitter cards. The homepage title and H1 gave different emphasis to the product's purpose. | Updated homepage metadata and H1. The six feature pages have distinct titles and descriptions and reuse the verified 1200 × 630 social image. |
| Structured data | Homepage already described the publisher, website and application, and policy pages already emitted breadcrumbs. | Preserved the existing graph and added visible breadcrumbs and corresponding JSON-LD to feature pages. |
| Preview indexing | Netlify preview defaults could be overridden to indexable. | Preview, branch and staging contexts remain noindex even when an indexing flag is inherited. |
| Accessibility | The homepage had a skip link, responsive navigation and dimensioned logo artwork. The hero's sample document started at heading level three. | Corrected the sample heading nesting. New pages include a main landmark, skip link, named breadcrumb and related navigation, and native FAQ controls. |
| Performance | The homepage uses self-hosted WOFF2 and dimensioned SVG wordmarks with PNG fallbacks. The preview is HTML and inline icons. The theme initializer required a synchronous asset request. The whole-app JavaScript budget was already exceeded by the baseline Node build. | Inlined the existing theme initialization on public HTML, added cache rules for public assets and verified per-route initial JS and CSS. Removed an experimental hydration change after it increased preload bytes. |

The code review checked feature claims against `content/site.json` and the relevant homepage components. Examples still use fictional data. Local AI copy is limited to compatible devices and models, with source review required. OCR accuracy, filing compliance and product performance claims were kept out of marketing promises.

See [SEO_TEST_REPORT.md](SEO_TEST_REPORT.md) for measurements and deployment limits.
