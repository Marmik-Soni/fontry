# Fontry

**feel the fonts.**

Fontry is a free, open-source font tester that runs entirely in your browser. Instead of a pangram on a white page, you put fonts into real layouts at real sizes (an Instagram post, a story, a YouTube thumbnail) and see how they actually look and feel together.

There is no account, no signup and no server. Your work is saved on your device, and Fontry keeps working offline.

> **Status:** planning and building in public. The architecture is locked ([docs/architecture.md](docs/architecture.md)) and the first code is next. Landing page is live at [fontry.marmiksoni.co](https://fontry.marmiksoni.co) yet.

---

## Why Fontry

Most font sites show a sample sentence at a fixed size. That tells you very little about how a typeface works in a real design: a bold headline next to a light subhead, a variable weight at 3 different sizes, or a pairing that falls apart on a phone-sized story.

Design tools can answer those questions, but they are heavy, they need an account, and they are built for everything except trying type.

Fontry does one job: **let you feel a font in context, fast.** Pick a canvas size, type, change fonts with the arrow keys, tune every axis and feature, and compare pairings side by side.

## What v1 does

**Canvas**

- One frame with size presets named by platform (Instagram post and story, X, LinkedIn, YouTube thumbnail, Facebook), common ratios, and a custom size.
- Solid or gradient background (linear or radial, up to 8 colour stops).
- Hand tool and zoom from 10% to 1600%. Text stays crystal clear at every zoom level and line breaks never shift.

**Text layers**

- As many text layers as you want. Drag them around with snap guides (Alt turns snapping off), nudge with the arrow keys.
- A layers panel where every row is shown in its own font. Reorder, rename, hide and lock.
- Select two layers and **swap their fonts** to test a pairing both ways.

**Type panel**

- Size, weight, line height, letter and word spacing, alignment, paragraph spacing, case, decoration, colour and opacity.
- **Variable fonts:** every axis the font has (weight, width, slant, optical size and custom axes), on a continuous slider.
- **OpenType features:** only the features the font really contains (ligatures, stylistic sets, tabular figures, fractions, and more), with readable names.
- Figma-style number fields: drag the label to scrub values, use arrows and Shift for steps.

**Fonts**

- Every Google Font, searchable, with each name previewed in its own typeface.
- **Arrow-key live preview:** move through the list and the selected layer changes instantly. Enter confirms, Esc reverts.
- The real, full font file is loaded on confirm, so every glyph, axis and feature is available. Fonts are never faked (no synthetic bold or italic).

**Everyday stuff**

- Undo and redo for everything: typing, moves, every slider and font change.
- Your canvas is saved automatically and reopens where you left off.
- Installable as an app, and it works offline.

## Roadmap

Fontry ships in small releases after v1, each focused on one thing.

| Release | What ships                                                                                                                                                           |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1**  | Canvas and presets, text layers, drag and snap, hand and zoom, full type panel, Google Fonts picker, layers panel, font swap, backgrounds, offline app, landing page |
| **R2**  | Export the canvas as a PNG at the exact preset size                                                                                                                  |
| **R3**  | **Your own fonts** plus a font details panel (designer, version, licence, glyph count, scripts)                                                                      |
| **R4**  | Font slots: keep 2 or 3 fonts per layer and flip between them with keys 1, 2, 3                                                                                      |
| **R5**  | Mixed styling inside one layer (a different font, weight or colour on a single word)                                                                                 |
| **R6**  | Full keyboard shortcuts, polish and a proper install experience                                                                                                      |

Ideas for later include grouping, glass text effects, a compare view and baseline snapping. Scope is kept tight on purpose.

### How "your own fonts" will work (R3)

Browsers handle installed fonts differently, so Fontry uses the best method each one allows:

- **Chrome, Edge and other Chromium browsers on Windows, Linux and ChromeOS:** allow access once and your installed fonts appear in the picker.
- **Mac and iPhone/iPad (any browser):** open your font files with the file picker, or drag and drop them on Mac and iPad. Safari does not let websites see installed fonts, so this is the reliable way.
- **Firefox and Android:** Fontry suggests opening it in Chrome or Edge for this feature.

Font files are read on your device and are **never uploaded**.

## How it works

- **Client-only.** Fontry is a static web app. There is no backend, no database and no login.
- **DOM text, not images.** Layers are real text rendered by the browser, so what you see is how the font actually renders. Zooming scales the whole frame and the browser repaints glyphs sharp after every zoom.
- **Fonts on demand.** Google Fonts previews load as tiny subsets (just the letters on screen). The full font file is fetched only when you pick a font, then parsed in a background worker to read its axes and features.
- **Saved locally.** Your canvas lives in your browser's IndexedDB. Fonts you use are cached so the canvas reopens with them, even offline.
- **Offline first.** A service worker caches the whole app after the first visit.

## Privacy

- No analytics scripts, no trackers, no cookies, no error reporting services.
- Your canvas and your font files stay on your device.
- The only outside requests are to Google Fonts, to load the fonts you choose.

## Browser support

The last two versions of Chrome, Edge, Firefox, Safari (macOS and iOS) and Samsung Internet, plus Firefox ESR. Fontry works on phones and tablets.

## Tech stack

| Area                      | Choice                                |
| ------------------------- | ------------------------------------- |
| UI                        | React 19 with React Compiler          |
| Routing and pre-rendering | React Router 8 (no server)            |
| Build                     | Vite 8, TypeScript 7, pnpm            |
| Text editing              | ProseMirror                           |
| State and storage         | Zustand, Immer, IndexedDB             |
| Font parsing              | fontkit (in a Web Worker)             |
| UI components and styling | React Aria Components, Tailwind CSS 4 |
| Offline                   | Service worker with Workbox           |
| Testing                   | Vitest, Playwright, axe               |
| Hosting                   | Cloudflare                            |

Every choice, the alternatives considered and the exact versions are in **[docs/architecture.md](docs/architecture.md)**.

## Running locally

> The app code has not landed yet. Once it does, this is all it takes.

Requirements: Node 26 and pnpm 12.

```bash
git clone https://github.com/Marmik-Soni/fontry.git
cd fontry
pnpm install
pnpm dev
```

## Contributing

Fontry is open source and contributions are welcome.

- **Ideas and feature requests:** start a [Discussion](https://github.com/Marmik-Soni/fontry/discussions) first. Fontry keeps a tight scope, so new features are agreed before anyone builds them.
- **Bugs:** open an issue with steps to reproduce.
- **Pull requests:** commits follow scoped Conventional Commits, for example `feat(editor): add line break support`, with a short bullet list in the body. The full workflow will live in `CONTRIBUTING.md` with the first code.

## License

[MIT](LICENSE) © Marmik Soni
