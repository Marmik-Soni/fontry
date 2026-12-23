# Pages and SEO

Routes, page titles, search engines and AI crawlers. The landing page itself is in [landing.md](landing.md).

## Router: React Router 8, framework mode, no server

- Config: `ssr: false` + `prerender`. Public pages are built to static HTML at build time, then hydrated.
- It's still one single-page app, so the landing-to-canvas morph works.

| URL           | Output                             | Notes                                                                                           |
| ------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/`           | `index.html` (pre-built)           | The landing page                                                                                |
| `/canvas`     | `canvas/index.html` (client shell) | `noindex`. Opens saved work. With no saved session, it goes to `/`                              |
| anything else | `404.html` (pre-built)             | Served with a real 404 status. A catch-all route renders the same page during in-app navigation |

- `/canvas/` redirects to `/canvas` (see [hosting.md](hosting.md)).
- The build moves the pre-built 404 to the root `404.html` (`react-router.config.ts`).

## Tab titles

- Landing: `fontry • feel the fonts`
- Canvas: `canvas • fontry`

## Technical SEO, AEO and GEO (v1 content = the landing page only)

1. **The landing page is pre-built HTML containing its real text.** The hero is pre-built in one fixed font, and the random font cycling starts after hydration.
2. **The animated H1 keeps the accessible name "Fontry".** The per-letter spans are `aria-hidden`.
3. **Each page has a title, meta description, canonical URL, Open Graph and Twitter tags,** using the approved OG image.
4. **JSON-LD structured data:** `WebApplication` (free, browser-based, design category), `WebSite`, and `Person` (the author, with GitHub and Bluesky as `sameAs`).
5. **`robots.txt` allows all search and AI crawlers:** GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended and Bingbot.
6. **Cloudflare:** "Block AI bots" and "Managed robots.txt" are switched **off**.
7. **`sitemap.xml` is generated at build.** `/canvas` is excluded.
8. **One canonical origin:** the production domain (for now `https://fontry.marmiksoni.co`; the final domain is TBD). `www` redirects to it with a 301.
9. **AI context files are generated at build** from the same content source as the HTML:
   - `/llms.txt`: a short summary and links.
   - `/llms-full.txt`: full context covering features, shortcuts, privacy and the roadmap.
   - A `.md` twin of each public page, for example `/index.md`.
10. **Search Console and Bing Webmaster Tools** both get the sitemap. Every production deploy pings IndexNow.
11. **Core Web Vitals budgets** are in [quality.md](quality.md#performance-budgets).

## Web app manifest scope

`id: "/"`, `scope: "/"`, `start_url: "/canvas"`.
