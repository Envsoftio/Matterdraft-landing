# CasePacket public landing SEO implementation

## Content and routing

`content/features.json` contains the six canonical feature paths, navigation labels and metadata. `content/feature-copy.json` holds the corresponding page copy. Keeping the datasets separate lets the shared footer link to every feature without importing every feature's body into the homepage. Nuxt registers exact routes with one template and prerenders them alongside the homepage and policies. The request path selects the correct record.

Each feature links to a specific interactive example, related features and the existing homepage early-access anchor. The existing form can show either registration or its closed state. The homepage footer links to all six routes and the homepage's AI, OCR and pagination copy links to relevant detail pages.

## Discovery and status codes

- The build generates `public/sitemap.xml` dynamically from the public page inventory. Entries are limited to the homepage, six features and three policies in an indexable build. Policy modification dates come from the existing source inventory. Changes require rebuilding and deploying.
- The production and preview deploy contexts use `https://casepacket.legal` for canonicals and social URLs. Build-resolved app config keeps rendered metadata aligned with crawl files and response headers. A locally configured HTTPS origin remains available for builds outside these contexts.
- Netlify deploy preview, branch deploy and explicit staging builds emit noindex meta and headers, a crawl block and an empty sitemap. Use `CONTEXT=staging` or `INDEXABLE=false` for other preview environments. Rebuild after changing the indexing settings.
- The Nitro request hook and static preview redirect registered slashless paths and explicit index files with 301 and preserve query parameters. Netlify uses Pretty URLs for slash variants and generated forced 301 rules for explicit index files. Unknown paths retain 404 handling. [Netlify redirect options](https://docs.netlify.com/manage/routing/redirects/redirect-options/#trailing-slash)
- The existing homepage graph links Organization, WebSite, WebPage and SoftwareApplication. Feature pages and policies emit BreadcrumbList. All public pages reuse the dimension-checked branded JPEG with descriptive image alt metadata.

## Performance

The public document head inlines the existing theme initializer and the static exporter hashes inline scripts into its content security policy. Marketing pages use the existing Manrope variable font and preload it. The styles and interaction code of the existing homepage feature examples are preserved. Fonts, brand graphics and share images have explicit SSR cache lifetimes. Fingerprinted build files retain immutable caching.

`npm run verify` checks the static export for canonical and social metadata, sitemap membership, server-rendered copy, FAQ and link destinations, JSON-LD, CSP coverage and initial page asset budgets. Whole-app JavaScript size is recorded alongside these checks.
