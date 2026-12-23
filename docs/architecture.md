# Fontry architecture and tech stack

This is the build blueprint for Fontry. Every decision here was planned and locked in December 2026, before any code was written. Versions were checked against the npm registry on 11 Dec 2026.

If you want to change a decision, open a Discussion first and explain what changes and why.

**Contents**

1. [Product scope](#1-product-scope)
2. [Framework, build, language, package manager](#2-framework-build-language-package-manager)
3. [Routing, pages and SEO](#3-routing-pages-and-seo)
4. [Text editing engine and data model](#4-text-editing-engine-and-data-model)
5. [Canvas rendering, drag, snap, pan and zoom](#5-canvas-rendering-drag-snap-pan-and-zoom)
6. [State, undo/redo, persistence](#6-state-undoredo-persistence)
7. [Fonts: loading, caching, parsing](#7-fonts-loading-caching-parsing)
8. [UI components, styling, colour](#8-ui-components-styling-colour)
9. [PWA and offline](#9-pwa-and-offline)
10. [Quality: lint, format, tests, commits, CI](#10-quality-lint-format-tests-commits-ci)
11. [Hosting and security](#11-hosting-and-security)
12. [Repo structure and contributing](#12-repo-structure-and-contributing)
13. [Performance budgets](#13-performance-budgets)
14. [Accessibility](#14-accessibility)
15. [Browser support](#15-browser-support)
16. [Later releases (planned, not in v1)](#16-later-releases-planned-not-in-v1)
17. [Package list](#17-package-list)

---

## 1. Product scope

Fontry is a free, open-source, client-only font tester. It has no server, no accounts and no signup.

**v1 includes:**

- One canvas (frame) with social-platform and ratio presets plus one custom size. There's no infinite canvas, no boards and never any photos.
- Multiple text layers, drag and snap, hand tool and zoom.
- A full Figma-level type panel (variable axes, OpenType features, spacing, paragraph, box sizing, decoration, case).
- A Google Fonts picker and a layers panel.
- Swapping fonts between two layers.
- A solid or gradient background.
- An offline-capable PWA.
- A landing page at `/` and the app at `/canvas`.

**Release order after v1:**

| Release | Contents                                                  |
| ------- | --------------------------------------------------------- |
| R2      | PNG export at preset size                                 |
| R3      | Your fonts (installed or local font files) + font details |
| R4      | Font slots                                                |
| R5      | Mixed styling inside a layer                              |
| R6      | Full shortcuts, polish, install                           |

**Rule:** no feature creep. Anything not listed here needs a Discussion first.

---

## 2. Framework, build, language, package manager

### UI framework: React 19.3.1 + React Compiler 1.0

- **Why React:**
  - The editor engine and the accessible component libraries support React first-class.
  - It has the largest contributor pool.
  - Its weak spot, high-frequency updates, is avoided by design: drag, pan and zoom write to the DOM directly (section 5).
- **React Compiler is on.** It memoizes automatically, so typing never re-renders the whole type panel and nobody hand-writes `useMemo` or `useCallback`.
  - It's set up through `@rolldown/plugin-babel` + `babel-plugin-react-compiler` (the optional peers of plugin-react 6).
- **No meta-framework.** Next.js, Remix-style servers and Astro were all considered and rejected, because there's no server.
  - Next.js would mean shipping server tooling and then switching it off.
  - Astro's type checker can't use TypeScript 7.
- **Rejected alternatives:**
  - Solid 2: weaker editor and accessibility ecosystem.
  - Svelte 5: TypeScript 7 can't type-check `.svelte` files.
  - Preact 11: compatibility edge cases.
  - Vanilla JS: we'd have to rebuild every accessible control.

### Build: Vite 8.4.2 + @vitejs/plugin-react 6.3.1

- Vite 8 uses Rolldown and Oxc, one Rust bundler for dev and production.
- `build.target`: Vite's default, `baseline-widely-available`.
- `build.sourcemap: true`. Source maps are public because the project is open source.
- The landing chunk is tiny. The canvas chunk is lazy-loaded and prefetched on CTA hover or focus, and during idle time on the landing page.
- Alias `@/` → `src/`, set in `resolve.alias` and tsconfig `paths`. There's no `baseUrl`, because TS 7 rejects it.
- There are no environment variables and no secrets in the app.

### Language: TypeScript 7.0.2 (native Go compiler)

- TS 7.0 ships no programmatic API, so typescript-eslint can't run on it. Linting uses Oxlint instead (section 10).
- **tsconfig:**
  - Strictness: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`.
  - Syntax limits: `verbatimModuleSyntax`, `isolatedModules`, `erasableSyntaxOnly`.
  - Modules and output: `module: "preserve"`, `moduleResolution: "bundler"`, `target: "ES2023"`, `lib: ["ES2023", "DOM", "DOM.Iterable"]`, `jsx: "react-jsx"`, `noEmit`, `skipLibCheck`.
  - `types: ["vite/client"]`, because TS 7 defaults `types` to an empty list.
- Type-checking is a separate `pnpm typecheck` step, because Vite doesn't type-check.

### Package manager: pnpm 12.28.0

- Pinned with `"packageManager": "pnpm@12.28.0"`, and pnpm manages its own version. We don't rely on Corepack, which Node stopped bundling.
- **Settings:**
  - `minimumReleaseAge: 1440` (no package version younger than 24 hours, for supply-chain safety).
  - Dependency install scripts are blocked, with an explicit allowlist.
  - Exact versions everywhere.
  - `engine-strict`.

### Runtime for tooling: Node 26 LTS

Pinned in `.nvmrc`, `engines: { "node": ">=26" }`, and the same version in CI.

### Shape

One package, no monorepo.

---

## 3. Routing, pages and SEO

### Router: React Router 8.5.4, framework mode, no server

- Config: `ssr: false` + `prerender`. Public pages are built to static HTML at build time, then hydrated.
- It's still one single-page app, so the landing-to-canvas morph works.

| URL           | Output                             | Notes                                                                                           |
| ------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/`           | `index.html` (pre-built)           | The landing page                                                                                |
| `/canvas`     | `canvas/index.html` (client shell) | `noindex`. Opens saved work. With no saved session, it goes to `/`                              |
| anything else | `404.html` (pre-built)             | Served with a real 404 status. A catch-all route renders the same page during in-app navigation |

- `/canvas/` redirects to `/canvas` (see the hosting config).
- Placing the pre-built 404 at the root `404.html` gets verified at scaffold.

### Returning users

- **There's no auto-redirect.** The site root always shows the landing page.
- **For users with saved work, the CTA reads "Continue →"** and has its own transition into their work. On hover, the canvas chunk _and_ the saved session are prefetched, so the canvas never appears empty mid-transition.
- **The CTA fades in after a quick IndexedDB check** (about 50ms), so nobody ever sees the label swap.
- `/canvas` (bookmark or installed app) opens the saved work directly.

### Transitions

- Uses React 19.3's stable `<ViewTransition>`.
- **New users:** the CTA morphs into the tools island, and the "Fontry" title becomes the first text layer, with a caret at the end. The two pairs share transition names.
- **The canvas code must already be loaded at click time.** If it isn't, we wait for it before starting the transition.
- Browsers without View Transitions switch instantly. Reduced motion gets a quick fade.

### Coming-soon phase (until the canvas ships)

- `/` shows only the "Fontry" wordmark (live font swaps as above) and the tagline "Feel the fonts." No CTA, no links, no form.
- **Background:** a living ribbon gradient, one WebGL fragment shader (`src/landing/ribbon-shader.ts`): two domain-warped ribbons in the brand colours, drawn to a budget of about 0.8 million pixels (3/4 size at most) and stretched, 30 fps at 1.25× speed, paused when the tab is hidden. It holds one still frame with reduced motion or when WebGL runs in software (no GPU), and shows a CSS gradient without WebGL. If the typical frame runs slower than about 22 fps, the canvas shrinks step by step (down to half). The brightest parts ease into white instead of clipping (clipping drew hard contour lines that crawled across large screens), and half a step of 8-bit noise stops banding. A film grain overlay (a 256 px noise tile at device-pixel size) is made in an idle moment from 1.5 s after load, encoded with `toBlob` into a `blob:` URL, and fades in.
- **Smooth first load:** the WebGL context asks for `powerPreference: 'low-power'` (no switch to the big GPU on dual-GPU laptops). The shader compiles in the background with `KHR_parallel_shader_compile` and the first frame draws once it is done; browsers without the extension compile as before.
- **Wordmark fonts:** 12, one or two for each kind of person choosing type: editorial (Playfair Display, Bodoni Moda, Fraunces), condensed (Bebas Neue), blackletter (Grenze Gotisch), pixel (Pixelify Sans), colour (Kalnia Glaze), ink traps (Bricolage Grotesque at 12 pt, 800), corporate (Source Serif 4), UI (Geist, Syne) and developers (JetBrains Mono). Every font gets the brand's capital height (never more than 1.3× its width) and sits on the brand's baseline, so the word never jumps. The brand font is part of the rotation. A swap is a **roll**: each letter slides up and out while the new one slides up in, left to right (about 0.5 s; idle swaps play it slower).
- **Wordmark fonts load one at a time, on demand:** the pool is shuffled once per visit and each font is its own tiny `css2?family=X&text=Fontry` request, never more than one download at a time, with an idle pause between fonts. Nothing downloads during the opening: loading starts about 4.3 s after load, or at the first hover if that comes sooner (that hover is remembered and plays as soon as a font is ready). After that the rest of the pool keeps loading in the background until all are cached. Failed fonts are skipped; three failures in a row stop it. With reduced motion, fonts load only once someone hovers.
- **Opening:** the ribbons drift in from the top-right and bottom-left corners: a soft, liquid-edged reveal travels along that diagonal to the middle over about 4 s while the light fades up.
- **Light and dark:** the page opens in the system colour scheme and follows it live. The toggle saves a choice on the device (`localStorage` key `fontry-theme`, readable before the first paint, unlike IndexedDB), and that choice wins from then on. An inline script, hashed into the CSP, sets `html.dark` before the first paint, so there's no flash. Switching fades the gradient, the background and the text over about 1 s. `theme-color` follows the mode.
- **Text is "tinted ink" in light mode:** near-black (`#2a2a2a` wordmark, `#262626` tagline) with `mix-blend-mode: multiply`, so the ribbon tints the words where it passes under them. The blend turns on only once a fade to light has finished. In dark mode the text is plain white.
- **Poster corners** replace the footer, on every screen size: "Coming soon 2027" bottom-left and the light/dark toggle ("Dark" / "Light") bottom-right, in small Inter text. There are no social links on the site.
- **Share image:** the approved two-glow OG image (`scripts/og/og_image.py`, same seeds), with the text multiplied in as tinted ink. It echoes the opening but does not have to match it.

### Tab titles

- Landing: `fontry • feel the fonts`
- Canvas: `canvas • fontry`

### Technical SEO, AEO and GEO (v1 content = the landing page only)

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
11. **Core Web Vitals budgets** are in section 13.

### Web app manifest scope

`id: "/"`, `scope: "/"`, `start_url: "/canvas"`.

---

## 4. Text editing engine and data model

### Engine: raw ProseMirror

- **Packages:** `prosemirror-model` 1.25.13, `prosemirror-state` 1.4.4, `prosemirror-view` 1.44.3, `prosemirror-transform` 1.12.8, `prosemirror-keymap` 1.2.3, `prosemirror-commands` 1.7.2.
- **Why:** it's the most battle-tested for typing correctness (IME, Android keyboards, selection), has had a stable 1.x API for years, and its schema enforces our model exactly. At 56 KB gzipped it's the smallest option.
- **Rejected:**
  - Tiptap 3: a ProseMirror wrapper we don't need, +42 KB.
  - Lexical 0.54: still 0.x and breaks between minor versions.
  - Slate 0.147: weaker IME and mobile support.
  - A custom editor: years of edge cases.
- **No `prosemirror-history`.** Undo is global (section 6).
- **No document features:** no lists, headings, links or formatting toolbars.

### Data model (our format is the source of truth; ProseMirror is only an adapter)

```ts
type FontRef =
  | { source: 'google'; family: string }
  | { source: 'local'; family: string; postscriptName?: string } // R3, Chromium desktop
  | { source: 'file'; family: string; hash: string }; // R3, Apple devices

interface TextLayer {
  id: string;
  name: string;
  x: number; // integer frame px
  y: number; // integer frame px
  width: number;
  widthMode: 'auto' | 'fixed';
  visible: boolean;
  locked: boolean;
  size: number; // stays per layer (also in R5)
  style: RunStyle; // layer default
  paragraphs: Paragraph[];
}

interface Paragraph {
  style?: Partial<ParagraphStyle>;
  runs: Run[];
}
interface Run {
  text: string;
  style?: Partial<RunStyle>;
} // overrides only
```

- **In v1, runs carry no overrides.** R5 adds the UI to write overrides to a selection, and the conversion, rendering and saving code handles overrides from day one, with tests.
- **Normalisation rules:**
  - Neighbouring runs with equal styles are merged.
  - Empty runs are dropped.
  - An empty paragraph keeps one empty run.
  - Run text never contains `\n`.
- **Enter** makes a new paragraph. **Shift+Enter** makes a line break inside the paragraph (a `hard_break` node).

### Behaviour

- **Only the layer being edited mounts a ProseMirror view.** Every other layer is static DOM rendered from its runs by the same style function, so text looks pixel-identical in both modes.
- **Entering and leaving edit mode:** double-click a layer, press Enter on a selected layer, or press T for a new layer to enter. Esc or clicking outside leaves.
- **Paste and drop are plain text only.** Line breaks become paragraphs.
- Each paragraph has `dir="auto"`, so RTL scripts work.
- **Spellcheck is on by default,** with a user toggle that also controls autocorrect. It's saved in prefs, and squiggles only appear on the layer being edited.
- **Accessibility:** `role="textbox"`, `aria-multiline`, and the label "Text layer: {name}".

---

## 5. Canvas rendering, drag, snap, pan and zoom

### Crystal-clear text at every zoom (hard rule)

- **Zoom is a CSS `scale()` on one World element.** Text is laid out once at real frame size, so **line breaks never change between zoom levels**.
- Multiplying font sizes by the zoom was rejected, because hinting and rounding shift line breaks.
- **`will-change: transform` is set only during an active gesture.** It's removed about 150ms after the gesture ends, so the browser repaints glyphs sharp at the new scale.
- **Whole pixels:**
  - Layer positions are integers in frame pixels.
  - The camera offset is rounded to device pixels (`Math.round(v * dpr) / dpr`).
  - We re-round when `devicePixelRatio` changes.
- **Text CSS on every layer:**
  - `font-synthesis: none`. Never fake a bold or italic.
  - `text-rendering: geometricPrecision`.
  - `font-kerning: normal`.
  - `font-optical-sizing: auto`.
  - OS-default font smoothing.

### DOM structure

```
Viewport   full screen, overflow hidden, touch-action none
└─ World   translate(x, y) scale(zoom)
   └─ Frame   exact preset size, solid/gradient background, clips content
      └─ Text layers   absolutely positioned at integer coordinates
Overlay    screen space, unscaled: selection, handles, hover, snap guides (1 device px)
```

- Hidden layers aren't rendered. Locked layers ignore canvas clicks but stay selectable in the layers panel.
- Layer sizes are measured with a `ResizeObserver` and kept in memory only.

### Drag and select

- **Custom code, about 300 lines,** built on Pointer Events with pointer capture.
  - Rejected: `react-moveable` and `@use-gesture` (both unmaintained), `@dnd-kit` (built for lists) and `interactjs` (heavy).
- **A 3px threshold** separates a click from a drag.
- **During a drag, React isn't involved:** each frame writes the transform to the DOM. On release, one integer x/y commit goes to the store as one undo step.
- **Modifiers:** Shift locks the axis, and Alt disables snapping.
- **Keyboard:** arrow keys nudge 1px, Shift+arrow nudges 10px.
- **Selection:** click to select, Shift+click to add or remove. There's no marquee selection in v1.
- **Resize:** left and right handles set the width and switch the layer to fixed width. There's no rotation in v1.

### Snapping

- **Targets:** frame edges and centre lines, plus other visible layers' edges and centres.
- **The threshold is 6 screen px,** converted through the zoom.
- **Targets are collected once at drag start.**
- **Guides:** 1-device-pixel magenta lines in the overlay.
- **Later:** baseline snapping and equal-spacing guides.

### Pan and zoom

| Input                                        | Action                 |
| -------------------------------------------- | ---------------------- |
| Trackpad scroll, mouse wheel                 | Pan                    |
| Pinch, Ctrl/⌘ + wheel                        | Zoom toward the cursor |
| H (Hand tool), Space+drag, middle mouse drag | Pan                    |
| Two-finger touch                             | Pan and pinch zoom     |
| Zoom menu                                    | Fit, 50%, 100%, 200%   |

- **The zoom range is 10% to 1600%.**
- **Safari's `gesture*` events** are handled too.
- **The browser's page zoom is blocked on the canvas only,** using a non-passive wheel listener.
- **Panning is clamped** so part of the frame always stays visible.
- **The frame fits the screen on load** and on every preset change.
- **The camera is applied to the DOM via `requestAnimationFrame`.** The zoom % label updates through a throttled subscription.

---

## 6. State, undo/redo, persistence

### Store: Zustand 5.1.0 + Immer 11.2.14

| Slice      | Holds                                                           | Saved            | Undoable                       |
| ---------- | --------------------------------------------------------------- | ---------------- | ------------------------------ |
| `document` | frame preset and size, background, layers (order, runs, styles) | yes              | yes                            |
| `ui`       | selection, tool, layer being edited, panel states               | no               | restored along with undo steps |
| `camera`   | pan, zoom                                                       | no (fit on load) | no                             |
| `prefs`    | spellcheck, recent fonts, last preset                           | yes (separately) | no                             |
| `fonts`    | load status                                                     | no               | no                             |

Rejected: Jotai, Redux Toolkit, Valtio, Mutative.

### Undo and redo (custom, about 120 lines)

- **Immutable document snapshots** with structural sharing. History holds 200 steps, in memory only.
- **Grouping rules:**
  - **Typing:** grouped until a 750ms pause, a caret jump, a layer switch, or any other action.
  - **Drag, resize and every slider:** one step per gesture.
  - **Arrow-key nudges:** grouped until a 1s gap.
  - **Font picker:** arrow-key preview creates no step, Enter creates one step, and Esc reverts the preview.
  - **Swap fonts:** one step.
- **Each step stores the selection and caret,** so undo puts you back exactly where you were.
- **Shortcuts:** ⌘Z / Ctrl+Z to undo, ⇧⌘Z / Ctrl+Shift+Z / Ctrl+Y to redo. They work inside the editor too.
- Rejected: zundo (stale) and Immer patches (more complex for no gain).

### Persistence: IndexedDB via idb-keyval 6.3.0

- **Keys:** `fontry-session` (the document) and `fontry-prefs`.
- **Saving:** 300ms after the last change, plus an immediate flush on `pagehide` and `visibilitychange`. There's no Zustand persist middleware.
- **Saved format:** `{ schemaVersion, savedAt, document }`, with a migration function for every schema bump.
- **Valibot 1.6.0** validates data on load. Corrupt data is copied to a backup key (never deleted) and the user goes to the landing page.
- **Two tabs:** Web Locks allows only one editing tab. The other tab shows "Fontry is open in another tab" with a **Use here** button.
- **`navigator.storage.persist()`** is requested on first save.
- **Known limits:**
  - Safari may evict storage for sites that aren't installed after a period of inactivity.
  - On iOS, a home-screen app's storage is separate from Safari's.
  - A file backup is a later feature, not v1.

---

## 7. Fonts: loading, caching, parsing

### Google Fonts list

- **The source is the Google Fonts Developer API,** called with `capability=VF`, `capability=WOFF2` and `sort=popularity`.
- **`scripts/fetch-google-fonts.ts` runs weekly in GitHub Actions,** using the API key stored as a repo secret. When the list changes, it opens a PR, `chore(fonts): update Google Fonts list`, which auto-merges once CI is green. **The key never reaches the app.**
- **Fields per family:** name, category, popularity rank, variants, axes (tag, min, max, default), scripts, last-modified date, and file paths (stored without the `fonts.gstatic.com/s/` prefix).
- **The list loads lazily** when the picker first opens, and it's precached for offline use.
- **The picker list is virtualised** with `@tanstack/react-virtual` 3.14.34.

### Three loading paths

1. **Picker row preview:** `css2?family=X&text=X`, a tiny subset, loaded only for visible rows.
2. **Arrow-key live preview on the layer:** `css2?family=X&text=<unique layer characters>`.
3. **Confirm (Enter):** the full, unsubsetted WOFF2 file is fetched as bytes. The bytes are registered with `FontFace` **and** sent to the parser, so one download serves both.

- **The layer keeps its old font until the new one is ready,** so there's no flash of fallback text. Large fonts show a progress ring.
- **Static families load per weight on demand,** and the weight control snaps to the weights that exist.
- **Private family names** (`fy-g-inter`, `fy-l-…`, `fy-f-<hash>`, and `fy-ui` for the UI font) mean a font installed on the computer can never silently replace the one being tested.
- **If a font can't load,** the layer uses a neutral fallback and the layers panel shows a "Font unavailable offline" warning.

### Caches

| Cache                                   | Contents          | Policy                                                                                          |
| --------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- |
| `fontry-fonts-v1` (app-managed)         | Full font files   | Fonts used in the saved canvas are pinned. Others are evicted least-recently-used beyond 150 MB |
| `fontry-font-previews` (service worker) | Preview subsets   | Cache-first, 30 days, 3,000 entries                                                             |
| Precache                                | Google Fonts list | Updated with each app release                                                                   |

### Parsing: fontkit 3.0.0 in a Web Worker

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

---

## 8. UI components, styling, colour

### Components: React Aria Components 1.23.0

- **It's headless and accessible,** with a built-in number field and colour components.
- **Measured size:** 89 KB gzipped for our component set, and none of it loads on the landing page.
- **Rejected:**
  - Base UI 1.9.0: 99 KB, with no colour picker.
  - Radix 1.8.4: 49 KB, but no number field or colour picker.
- **Figma-style drag-to-scrub on number labels is our own code,** about 60 lines, using Pointer Lock. It works on touch too.

### Styling: Tailwind CSS 4.3.5 (`@tailwindcss/vite`)

- **Tailwind styles the app UI only.** Canvas text is styled with inline styles from the shared style function, and the frame resets inherited styles, so UI CSS can never leak into a tested font.
- **Tokens live in `@theme`** as CSS variables: colours, spacing, radii, shadows, z-index and durations.
- **v1 ships a light UI only.** The tokens are ready for a dark theme later.
- **Helpers:** `clsx` 2.1.1 only. There's no `tailwind-merge` and no `cva`.

### UI font: Inter 4

The app chrome (panels, menus, labels, the font box, tooltips) uses **Inter**. It's what Figma uses, it's built for interfaces, and it stays out of the way of the fonts being tested.

- **Source:** the variable `Inter[opsz,wght].ttf` (4.001) from `google/fonts` (`ofl/inter`), under the SIL Open Font License 1.1. The licence is committed next to the file as `OFL-Inter.txt`.
- **Why not `@fontsource-variable/inter`:** its subsets drop the features we use (`case`, `zero`, `cv05`) and the shortcut glyphs (⌘ ⇧ ⌥ ⌫ ↵).
- **One file, made once and committed:** `src/assets/fonts/inter-ui.woff2`, about 73 KB. It has both axes (`wght` 100–900, `opsz` 14–32), Latin plus the shortcut glyphs, and only the features we use. The exact command is in `src/assets/fonts/README.md`:

  ```sh
  pyftsubset "Inter[opsz,wght].ttf" --flavor=woff2 --output-file=inter-ui.woff2 \
    --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+00D7,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2303,U+2318,U+2325,U+232B,U+21B5,U+21E5,U+21E7,U+238B,U+2713" \
    --layout-features="kern,calt,ccmp,locl,mark,mkmk,case,tnum,pnum,zero,cv05,cv08,ss02,frac,numr,dnom"
  ```

- **Private family name `fy-ui`,** following the convention in section 7. An Inter installed on the computer, or an Inter layer being tested on the canvas, can never change how the UI renders.
- **Loading:** the `@font-face` lives in the app CSS, so Vite hashes the file and it lands in the precache (section 9). `/canvas` preloads it. `font-display: block` with a short fallback stack (`fy-ui, system-ui, sans-serif`) stops the UI from flashing in another font on the first visit. After that it comes from the precache.
- **Token:** `--font-ui` in `@theme`, set on the app root only. The canvas frame resets it, like every other inherited style.
- **Settings:**
  - `font-optical-sizing: auto` lets the `opsz` axis open up small labels and tighten the big font box, with no tuning from us.
  - `font-feature-settings: "cv05"` everywhere: the lowercase l gets a tail, so "Il1" is readable in layer names and font names.
  - `font-variant-numeric: tabular-nums` on every number field, scrub label and zoom readout, so values don't jitter while scrubbing.
  - Shortcut hints use `case` so ⌘ and arrows sit level with capitals.
- **Rejected:** Instrument Sans (cramped at 11px), Geist, IBM Plex Sans, DM Sans (no tabular figures), plus a round of more expressive faces (Recursive, Martian Mono, Bricolage Grotesque and others). Neutral won: the fonts being tested are the show.

### Icons and animation

- **Icons:** `lucide-react` 1.90.0, plus our own SVG icons for typography-specific concepts.
- **Animation has no library:** CSS, Web Animations and `<ViewTransition>`. Reduced motion is respected everywhere.
- **Notices** use React Aria's toast region. There's no command palette.
- **Tooltips** show the name plus the shortcut. They appear after 500ms on hover and immediately on keyboard focus.

### Colour picker (built from React Aria parts)

- **Controls:** a saturation and brightness area, hue and opacity sliders, a hex field and an opacity % field.
- **Format switch:** Hex, RGB or HSL.
- **EyeDropper button:** Chromium only, and hidden elsewhere.
- **"Colours in this canvas" row:** derived automatically, never stored.
- **Storage:** sRGB as `#RRGGBBAA`.

### Gradient background

- **Types:** linear and radial (centred), with an angle dial plus a number field.
- **Stops:**
  - Click the bar to add a stop, drag to move it, and press Backspace to delete it.
  - Clicking a stop opens the picker.
  - You can have 2 to 8 stops.
- **Stored as** `{ type, angle, stops: [{ offset, color }] }`.
- **Colours interpolate in sRGB,** so the R2 PNG export matches the screen exactly.

---

## 9. PWA and offline

- **Tooling:** `vite-plugin-pwa` 2.0.0 in `injectManifest` mode, with our own TypeScript service worker (`src/sw.ts`) using Workbox 7.4 modules.
  - **At scaffold, verify** that React Router's pre-built HTML lands in the precache. The fallback is a post-build `workbox-build` script.
  - The service worker is off in dev. Offline behaviour is tested with `pnpm preview`.

| Request                                 | Strategy                            |
| --------------------------------------- | ----------------------------------- |
| App code, CSS, icons, Google Fonts list | Precached, versioned by hash        |
| `/`                                     | Pre-built landing from the precache |
| `/canvas`                               | Canvas shell from the precache      |
| Other navigations                       | Pre-built 404 from the precache     |
| fonts.gstatic.com previews              | Cache-first, 30 days, 3,000 entries |
| fonts.googleapis.com CSS                | Stale-while-revalidate, 30 days     |
| Full font files                         | App-managed cache (section 7)       |

- **Updates:** the new version downloads in the background, and a toast offers "New version available · Reload". The app never auto-reloads while you're working.
- **Offline cues:** an "Offline" pill appears, and the picker groups fonts already on the device under "Available offline".
- **Manifest:**
  - `name` and `short_name`: "Fontry".
  - `id: "/"`, `scope: "/"`, `start_url: "/canvas"`, `display: "standalone"`.
  - White theme and background colours.
- **Icons** (192, 512, 512 maskable and a 180 Apple touch icon) are generated from one SVG by `@vite-pwa/assets-generator` 2.0.0.
  - **v1 uses a temporary icon:** a black Instrument Serif "F" on white. The real icon is designed before R6.

---

## 10. Quality: lint, format, tests, commits, CI

### Lint and format

- **Oxlint 1.97.0 with type-aware rules** (`oxlint-tsgolint` 7.0.2009), plus its React hooks and React Compiler rules.
- **Prettier 3.10.2** with `prettier-plugin-tailwindcss` 0.8.1.
- **knip 6.55.0** finds unused files, exports and dependencies.

### Tests

| Layer               | Tool                                           | Scope                                                                                                                                           |
| ------------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit                | Vitest 5.1.2                                   | Run normalisation, undo grouping, snap maths, migrations, font metadata                                                                         |
| Component           | Vitest browser mode + Playwright               | Panels, editor and colour picker in real Chromium, Firefox and WebKit                                                                           |
| End-to-end          | Playwright 1.66.0                              | Landing → canvas, typing, font change, drag and snap, undo, reload persistence, offline, 404. Runs in 3 engines plus iPhone and Pixel emulation |
| Visual              | Playwright screenshots (official Docker image) | Identical line breaks at 25%, 100% and 800% zoom                                                                                                |
| Accessibility       | @axe-core/playwright 4.14.1                    | Every screen and open panel                                                                                                                     |
| SEO and performance | Lighthouse CI (`@lhci/cli` 0.17.0)             | Landing: SEO, accessibility and best practices = 100, performance ≥ 95                                                                          |

**Tests never hit Google Fonts.** They use open-licence fixture fonts stored in `tests/fixtures/fonts`.

### Commits and releases

- **Scoped Conventional Commits:** `type(scope): summary`, with concise bullet points in the body.
  - **Types:** `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `chore`, `ci`.
  - **Scopes:** `landing`, `canvas`, `editor`, `model`, `store`, `fonts`, `panels`, `ui`, `pwa`, `seo`, `deps`, `ci`, `release`.

```
feat(editor): add Shift+Enter line break

- add hard_break node to the ProseMirror schema
- render it identically in the static layer renderer
- cover with a unit test for run normalisation
```

- **Enforcement:** a lefthook `commit-msg` hook checks locally, and CI checks the PR title. PRs are squash-merged.
- **lefthook 2.3.2 pre-commit** formats and lints only the staged files.
- **release-please** 17.12.0 generates the changelog and a tagged GitHub release for each Fontry release.

### CI (GitHub Actions)

- **On every pull request,** jobs run in parallel with a cached pnpm store:
  1. Typecheck, lint, format check and knip.
  2. Unit and component tests in 3 browsers.
  3. Build, then size-limit budgets.
  4. Playwright end-to-end, sharded.
  5. axe and Lighthouse CI.
  6. On failure, the Playwright report is uploaded.
- **Docs-only changes** (`docs/`, `LICENSE`, and Markdown outside `src/` and `public/`) run only the format check.
- **On every push to `main`,** the same jobs run again. When they pass, the `go-live` job moves the `production` branch to that commit, and Cloudflare deploys it (section 11).
  - A newer push cancels the run before it. The new run is compared with what is live, so it covers every change that isn't live yet.
  - `production` only moves forward, never back to an older commit. Only CI pushes to it.
- **Weekly:** the Google Fonts list refresh (section 7).
- **Dependencies:** Renovate, with a weekly grouped PR, the 24-hour release-age rule, and no automerge.
- **`main` is protected** (repository ruleset "Protect main"):
  - No deletion and no force pushes.
  - Changes land only through a pull request, squash merge only, with all review threads resolved.
  - Required approvals: **0**. GitHub never lets a PR's author approve their own PR, and the maintainer authors most PRs, so a required approval would block every merge. `CODEOWNERS` still auto-requests the maintainer's review on contributor PRs.
  - Required status checks are added once the CI workflow exists (first code PR).
  - Repository admins can bypass in an emergency.

---

## 11. Hosting and security

### Cloudflare Workers static assets

- **Why Cloudflare:** static requests and bandwidth are free and uncapped.
  - Vercel Hobby was rejected: it pauses a project for 30 days after 1M requests or 100 GB in a month, and a viral launch could hit that.
  - Workers was chosen over Pages because it's Cloudflare's direction for new projects.
- **Requirement:** the production domain's DNS must be on Cloudflare.
- **Deploys:** Workers Builds (Git integration). Every PR gets a preview URL. The production branch in Cloudflare is `production`, not `main`: CI moves it once the tests on `main` pass (section 10). The deploy command also pings IndexNow.
- **`wrangler.jsonc`** (wrangler 4.173.1):
  - `assets.directory` = the build output.
  - `not_found_handling: "404-page"`.
  - `html_handling: "drop-trailing-slash"`.
- **Redirects:** `www.` → the bare production domain with a 301. HTTPS only, HSTS with preload.
- **Dashboard settings:** "Block AI bots" **off**, and "Managed robots.txt" **off**.

### Headers (`public/_headers`)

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

### Privacy

- **No analytics script and no error tracker.** Nothing leaves the device.
- **Visit counts** come from Cloudflare's server-side stats.
- **Crash screen:** it offers "Copy error details" for a GitHub issue.

---

## 12. Repo structure and contributing

```
fontry/
├─ src/
│  ├─ routes/        landing, canvas, 404
│  ├─ canvas/        viewport, camera, frame, overlay, drag, snap
│  ├─ editor/        ProseMirror schema + adapter
│  ├─ model/         types, normalise, migrations, Valibot schemas
│  ├─ store/         slices, history, persistence
│  ├─ fonts/         Google list, loader, caches, fontkit worker
│  ├─ panels/        type panel, layers, font picker, colour
│  ├─ ui/            our components on React Aria
│  ├─ content/       landing copy + llms.txt sources
│  └─ sw.ts          service worker
├─ public/           _headers, robots.txt, icons, OG image
├─ scripts/          fetch-google-fonts, generate-llms, csp-hashes, indexnow
├─ tests/            e2e, visual, fixtures/fonts
├─ docs/             architecture.md, decisions/
└─ .github/          workflows, issue + PR templates, CODEOWNERS
```

- **Root files:** `.nvmrc`, `.editorconfig`, `.gitattributes` (LF), `wrangler.jsonc`, `react-router.config.ts`, `vite.config.ts`, `tsconfig.json`, `.oxlintrc.json`, `lefthook.yml`, `renovate.json`.
- **Community files:**
  - README.
  - CONTRIBUTING.md: setup, scripts, an architecture tour, commit rules, testing, and the scope rule.
  - CODE_OF_CONDUCT.md (Contributor Covenant), SECURITY.md, and the MIT LICENSE.
  - There's no CLA.
- **Issue templates:** bug and feature idea (which points to Discussions). There's also a PR template.
- **Labels:** `good first issue` and `help wanted`. GitHub Discussions are enabled for ideas.

---

## 13. Performance budgets

**Size budgets** (enforced by size-limit 14.3.0, CI fails if exceeded):

| Item                                           | Budget (gzipped) |
| ---------------------------------------------- | ---------------- |
| Landing JS (React + router + landing)          | ≤ 120 KB         |
| Canvas chunk                                   | ≤ 300 KB         |
| fontkit worker                                 | ≤ 160 KB         |
| All CSS                                        | ≤ 25 KB          |
| UI font (`inter-ui.woff2`, already compressed) | ≤ 80 KB          |
| Total offline precache                         | ≤ 1.2 MB         |

The landing JS budget was 90 KB until the scaffold measured React DOM 19.3 and React Router 8.5 alone at about 115 KB gzipped.

**Speed targets** (checked with Playwright traces):

- **Landing:** LCP ≤ 1.2s on mid-range 4G, CLS 0, INP ≤ 100ms.
- **Canvas:**
  - A keystroke is painted within one frame with 30 layers.
  - Drag, pan and zoom hold 60fps.
  - The font preview appears ≤ 150ms after an arrow key.

---

## 14. Accessibility

Target: **WCAG 2.2 AA** for all UI.

- **Everything works without a mouse.** The layers panel is the keyboard and screen-reader view of the canvas: select a layer, move it with the arrows, press Enter to edit and Esc to leave.
- **Focus is always visible.** Targets are ≥ 24px, and 44px on touch devices.
- **A polite live region announces key actions,** such as "Font changed to Inter" or "Undid: move layer".
- **Reduced motion is respected.** The UI works at 200% browser zoom.
- **Text colours are not contrast-checked,** because the user's design is the user's choice.
- **Manual pass before each release:** VoiceOver (macOS and iOS) and NVDA (Windows).
- English only in v1.

---

## 15. Browser support

- **Supported:** the last 2 versions of Chrome, Edge, Firefox, Safari (macOS and iOS) and Samsung Internet, plus Firefox ESR.
- **Build target:** Baseline widely available (Chrome and Edge 111+, Firefox 114+, Safari 16.4+).
- **Startup feature check:** FontFace, IndexedDB, variable-font CSS and Pointer Events. If any is missing, a friendly "please update your browser" screen appears.
- **Graceful extras:**
  - View Transitions: no morph without it.
  - EyeDropper: hidden.
  - Web Locks: a warning only.
  - Font access: see R3.
- **Phones and tablets work.** The mobile layout gets designed with the UI.

---

## 16. Later releases (planned, not in v1)

### R2: PNG export

- **Output:** the exact preset size, identical to the screen.
- **Approach:**
  - Start with SVG `foreignObject` rendering (`modern-screenshot` 4.7.0), which uses the browser's own text engine.
  - The fallback is our own renderer: fontkit glyph outlines placed on line positions measured from the DOM.
  - Chrome's HTML-in-Canvas API was rejected for now, because it's Chrome only.
- **R2 starts with a fidelity test:** comparing screen vs export across Chromium, Firefox and WebKit, covering variable fonts, `ss01`, gradients, Arabic and Devanagari.
- **The export is drawn from the clean rendering,** so no selection boxes, handles or spellcheck marks appear in it.
- **Saving:** a download on desktop, and the share sheet on iOS ("Save Image"). The file is named `fontry-<preset>-<date>.png`.

### R3: Your fonts

The method is chosen by capability:

| Platform                                         | Method                                                                                                                                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium desktop (Windows, Linux, ChromeOS)      | Local Font Access API (`queryLocalFonts()`) behind a full-screen permission explainer. Rows preview via `local()`, and picking reads the bytes (`blob()`) for full axes, features and details       |
| Apple devices (Mac in any browser, iPhone, iPad) | **Open font files.** Multi-file picker plus drag and drop (Mac, from Finder or Font Book; iPad, from Files). Files are read on the device and never uploaded. Bytes are stored in IndexedDB by hash |
| Firefox (any OS), Android                        | A friendly "use Chrome or Edge for your installed fonts" message                                                                                                                                    |

- **Why Apple devices need files:** Safari only exposes OS-bundled fonts to websites, and iOS browsers all use Safari's engine.
- **Tutorial copy for Apple devices:** "Keep your font files in Downloads, tap **Open fonts**, go to Downloads, select them." Pickers remember the last folder. On iOS there's one extra hint: tap a `.zip` in Files to unzip it. The iOS flow must feel effortless.
- **The file picker accepts any file** and validates it by parsing, because iOS greys out unknown font types. Accepted formats: TTF, OTF, WOFF, WOFF2 and TTC.
- **Drag and drop:** while dragging, a full-canvas overlay says "Drop fonts to add them".
- **R3 also adds the font details panel** (designer, version, licence, glyph count, scripts).

### R4 to R6

- **R4: Font slots.**
- **R5: Mixed styling.** Uses the run overrides already in the model.
- **R6: Full shortcuts, polish, install.** Includes the real app icon.
- **Ideas backlog:** grouping, glass text effects, compare view, baseline snapping, equal-spacing guides, file backup and restore, per-font SEO pages.

---

## 17. Package list

**Runtime dependencies**

| Package                                                               | Version                                           |
| --------------------------------------------------------------------- | ------------------------------------------------- |
| react, react-dom                                                      | 19.3.1                                            |
| react-router                                                          | 8.5.4                                             |
| prosemirror-model / -state / -view / -transform / -keymap / -commands | 1.25.13 / 1.4.4 / 1.44.3 / 1.12.8 / 1.2.3 / 1.7.2 |
| zustand                                                               | 5.1.0                                             |
| immer                                                                 | 11.2.14                                           |
| idb-keyval                                                            | 6.3.0                                             |
| valibot                                                               | 1.6.0                                             |
| fontkit                                                               | 3.0.0                                             |
| @tanstack/react-virtual                                               | 3.14.34                                           |
| react-aria-components                                                 | 1.23.0                                            |
| lucide-react                                                          | 1.90.0                                            |
| clsx                                                                  | 2.1.1                                             |
| workbox-precaching / -routing / -strategies / -expiration             | 7.4.x                                             |

**Dev dependencies**

| Package                            | Version  |
| ---------------------------------- | -------- |
| vite                               | 8.4.2    |
| @vitejs/plugin-react               | 6.3.1    |
| @react-router/dev                  | 8.5.4    |
| babel-plugin-react-compiler        | 1.0.0    |
| @rolldown/plugin-babel             | 0.3.2    |
| typescript                         | 7.0.2    |
| @types/react, @types/react-dom     | 19.3.x   |
| tailwindcss, @tailwindcss/vite     | 4.3.5    |
| vite-plugin-pwa                    | 2.0.0    |
| @vite-pwa/assets-generator         | 2.0.0    |
| oxlint                             | 1.97.0   |
| oxlint-tsgolint                    | 7.0.2009 |
| prettier                           | 3.10.2   |
| prettier-plugin-tailwindcss        | 0.8.1    |
| knip                               | 6.55.0   |
| vitest, @vitest/browser-playwright | 5.1.2    |
| @playwright/test                   | 1.66.0   |
| @axe-core/playwright               | 4.14.1   |
| @lhci/cli                          | 0.17.0   |
| size-limit, @size-limit/file       | 14.3.0   |
| lefthook                           | 2.3.2    |
| wrangler                           | 4.173.1  |

**R2 later:** `modern-screenshot` 4.7.0.

**GitHub apps:** Renovate, release-please.
