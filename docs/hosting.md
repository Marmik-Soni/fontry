# Hosting and security

Cloudflare, response headers and privacy.

## Cloudflare Workers static assets

- **Why Cloudflare:** static requests and bandwidth are free and uncapped.
  - Vercel Hobby was rejected: it pauses a project for 30 days after 1M requests or 100 GB in a month, and a viral launch could hit that.
  - Workers was chosen over Pages because it's Cloudflare's direction for new projects.
- **Requirement:** the production domain's DNS must be on Cloudflare.
- **Deploys:** Workers Builds (Git integration). Every PR gets a preview URL. The production branch in Cloudflare is `production`, not `main`: CI moves it once the tests on `main` pass ([quality.md](quality.md#ci-github-actions)). The deploy command also pings IndexNow.
- **`wrangler.jsonc`** (wrangler):
  - `assets.directory` = the build output.
  - `not_found_handling: "404-page"`.
  - `html_handling: "drop-trailing-slash"`.
- **Redirects:** `www.` → the bare production domain with a 301. HTTPS only, HSTS with preload.
- **Dashboard settings:** "Block AI bots" **off**, and "Managed robots.txt" **off**.

## Headers (`public/_headers`)

- **Caching:**
  - Hashed assets: `Cache-Control: public, max-age=31536000, immutable`.
  - HTML, `sw.js` and the manifest: `Cache-Control: no-cache`.
- **`Content-Security-Policy`:**
  - `default-src 'self'`
  - `script-src 'self'` plus build-computed hashes for React Router's inline boot script
  - `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com` (canvas text uses inline styles)
  - `font-src 'self' https://fonts.gstatic.com data: blob:`
  - `connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com`
  - `img-src 'self' data: blob:`
  - `worker-src 'self' blob:`
  - `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'none'`
- **Other headers:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Cross-Origin-Opener-Policy: same-origin`, and a `Permissions-Policy` that allows only `local-fonts` (R3) and blocks camera, microphone and geolocation.

## Privacy

- **No analytics script and no error tracker.** Nothing leaves the device.
- **Visit counts** come from Cloudflare's server-side stats.
- **Crash screen:** it offers "Copy error details" for a GitHub issue.
