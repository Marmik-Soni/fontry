# Offline and PWA

The service worker, caching, updates and the install manifest.

- **Tooling:** `vite-plugin-pwa` in `injectManifest` mode, with our own TypeScript service worker (`src/sw.ts`) using Workbox modules.
  - **When it's added, verify** that React Router's pre-built HTML lands in the precache. The fallback is a post-build `workbox-build` script.
  - The service worker is off in dev. Offline behaviour is tested with `pnpm preview`.

| Request                                 | Strategy                                        |
| --------------------------------------- | ----------------------------------------------- |
| App code, CSS, icons, Google Fonts list | Precached, versioned by hash                    |
| `/`                                     | Pre-built landing from the precache             |
| `/canvas`                               | Canvas shell from the precache                  |
| Other navigations                       | Pre-built 404 from the precache                 |
| fonts.gstatic.com previews              | Cache-first, 30 days, 3,000 entries             |
| fonts.googleapis.com CSS                | Stale-while-revalidate, 30 days                 |
| Full font files                         | App-managed cache ([fonts.md](fonts.md#caches)) |

- **Updates:** the new version downloads in the background, and a toast offers "New version available · Reload". The app never auto-reloads while you're working.
- **Offline cues:** an "Offline" pill appears, and the picker groups fonts already on the device under "Available offline".
- **Manifest:**
  - `name` and `short_name`: "Fontry".
  - `id: "/"`, `scope: "/"`, `start_url: "/canvas"`, `display: "standalone"`.
  - White theme and background colours.
- **Icons** (192, 512, 512 maskable and a 180 Apple touch icon) are generated from one SVG by `@vite-pwa/assets-generator`.
  - **v1 uses a temporary icon:** a black Instrument Serif "F" on white. The real icon is designed before R6.
