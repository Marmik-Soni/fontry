# Fonts

How tested fonts are listed, loaded, cached and read. The font used by the app itself is in [ui.md](ui.md#ui-font-inter-4).

## Google Fonts list

- **The source is the Google Fonts Developer API,** called with `capability=VF`, `capability=WOFF2` and `sort=popularity`.
- **`scripts/fetch-google-fonts.ts` runs weekly in GitHub Actions,** using the API key stored as a repo secret. When the list changes, it opens a PR, `chore(fonts): update Google Fonts list`, which auto-merges once CI is green. **The key never reaches the app.**
- **Fields per family:** name, category, popularity rank, variants, axes (tag, min, max, default), scripts, last-modified date, and file paths (stored without the `fonts.gstatic.com/s/` prefix).
- **The list loads lazily** when the picker first opens, and it's precached for offline use.
- **The picker list is virtualised** with `@tanstack/react-virtual`.

## Three loading paths

1. **Picker row preview:** `css2?family=X&text=X`, a tiny subset, loaded only for visible rows.
2. **Arrow-key live preview on the layer:** `css2?family=X&text=<unique layer characters>`.
3. **Confirm (Enter):** the full, unsubsetted WOFF2 file is fetched as bytes. The bytes are registered with `FontFace` **and** sent to the parser, so one download serves both.

- **The layer keeps its old font until the new one is ready,** so there's no flash of fallback text. Large fonts show a progress ring.
- **Static families load per weight on demand,** and the weight control snaps to the weights that exist.
- **Private family names** (`fy-g-inter`, `fy-l-…`, `fy-f-<hash>`, and `fy-ui` for the UI font) mean a font installed on the computer can never silently replace the one being tested.
- **If a font can't load,** the layer uses a neutral fallback and the layers panel shows a "Font unavailable offline" warning.

## Caches

| Cache                                   | Contents          | Policy                                                                                          |
| --------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| `fontry-fonts-v1` (app-managed)         | Full font files   | Fonts used in the saved canvas are pinned. Others are evicted least-recently-used beyond 150 MB |
| `fontry-font-previews` (service worker) | Preview subsets   | Cache-first, 30 days, 3,000 entries                                                             |
| Precache                                | Google Fonts list | Updated with each app release                                                                   |

## Parsing: fontkit in a Web Worker

- **What it reads:** variable axes and named instances, available OpenType features, stylistic set names (where present), and the name table (designer, version, licence), glyph count and supported scripts.
- **It loads lazily,** off the main thread, and results are cached in memory.
- **Rejected:**
  - opentype.js 2.0.1: no built-in WOFF2.
  - harfbuzzjs: about 400 KB of wasm, and it's a shaper.
  - A hand-written parser: WOFF2 decoding is too hard.
- **Applying values in CSS:**
  - Registered axes use the proper CSS properties: `font-weight`, `font-stretch`, `font-style: oblique`, `font-optical-sizing`.
  - Only custom axes go into `font-variation-settings`.
  - Features use `font-feature-settings`, with human-readable names from a built-in table.
