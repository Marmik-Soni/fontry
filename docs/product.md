# Product

What Fontry is, what v1 includes and what comes later.

Fontry is a free, open-source, client-only font tester. It has no server, no accounts and no signup. It's for designers, developers and anyone choosing type. It is not a design tool.

**Rule:** no feature creep. Anything not listed here needs a Discussion first, and nothing from a later release gets built while working on an earlier one.

## Roadmap

| Release | Contents                                                                                                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **v1**  | Canvas and presets, text layers, drag and snap, hand and zoom, full type panel, Google Fonts picker, layers panel, font swap, backgrounds, offline app, landing page |
| **R2**  | PNG export at the exact preset size                                                                                                                                  |
| **R3**  | Your fonts (installed or local font files) + font details panel                                                                                                      |
| **R4**  | Font slots: 2 or 3 fonts per layer, flipped with keys 1, 2, 3                                                                                                        |
| **R5**  | Mixed styling inside one layer                                                                                                                                       |
| **R6**  | Full keyboard shortcuts, polish, install experience                                                                                                                  |

Until the canvas ships, the site shows a [coming-soon landing page](landing.md#coming-soon-phase-until-the-canvas-ships).

## What v1 does

### Canvas

- One frame with size presets named by platform (Instagram post and story, X, LinkedIn, YouTube thumbnail, Facebook), common ratios, and one custom size.
- No infinite canvas, no boards and **never any photos**. Presets are sizes only, not designed templates.
- Solid or gradient background (linear or radial, up to 8 colour stops).
- Hand tool and zoom from 10% to 1600%. Text stays crystal clear at every zoom level and line breaks never shift.

### Text layers

- As many text layers as you want. Drag them around with snap guides (Alt turns snapping off), nudge with the arrow keys.
- A layers panel where every row is shown in its own font. Reorder, rename, hide and lock.
- Select two layers and **swap their fonts** to test a pairing both ways.

### Type panel

- Size, weight, line height, letter and word spacing, alignment, paragraph spacing, box sizing, case, decoration, colour and opacity.
- **Variable fonts:** every axis the font has (weight, width, slant, optical size and custom axes), on a continuous slider.
- **OpenType features:** only the features the font really contains (ligatures, stylistic sets, tabular figures, fractions, and more), with readable names.
- Figma-style number fields: drag the label to scrub values, use arrows and Shift for steps.

### Fonts

- Every Google Font, searchable, with each name previewed in its own typeface.
- **Arrow-key live preview:** move through the list and the selected layer changes instantly. Enter confirms, Esc reverts.
- The real, full font file is loaded on confirm, so every glyph, axis and feature is available. Fonts are never faked (no synthetic bold or italic).

### Everyday stuff

- Undo and redo for everything: typing, moves, every slider and font change.
- Your canvas is saved automatically and reopens where you left off.
- Installable as an app, and it works offline.

### Pages

- A landing page at `/` and the app at `/canvas`. See [pages.md](pages.md).

## Later releases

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
- **404 page game:** the quick brown fox runs, and Space makes it jump, like the Chrome dino game. Not scheduled yet.
