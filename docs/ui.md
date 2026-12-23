# UI and design system

Components, styling, the UI font, icons, the colour picker and the gradient editor.

## Components: React Aria Components

- **It's headless and accessible,** with a built-in number field and colour components.
- **Measured size:** 89 KB gzipped for our component set, and none of it loads on the landing page.
- **Rejected:**
  - Base UI 1.9.0: 99 KB, with no colour picker.
  - Radix 1.8.4: 49 KB, but no number field or colour picker.
- **Figma-style drag-to-scrub on number labels is our own code,** about 60 lines, using Pointer Lock. It works on touch too.

## Styling: Tailwind CSS 4 (`@tailwindcss/vite`)

- **Tailwind styles the app UI only.** Canvas text is styled with inline styles from the shared style function, and the frame resets inherited styles, so UI CSS can never leak into a tested font.
- **Tokens live in `@theme`** as CSS variables: colours, spacing, radii, shadows, z-index and durations.
- **v1 ships a light app UI only** (the landing page has its own [light and dark modes](landing.md#coming-soon-phase-until-the-canvas-ships)). The tokens are ready for a dark theme later.
- **Helpers:** `clsx` only. There's no `tailwind-merge` and no `cva`.

## UI font: Inter 4

The app chrome (panels, menus, labels, the font box, tooltips) uses **Inter**. It's what Figma uses, it's built for interfaces, and it stays out of the way of the fonts being tested.

- **Source:** the variable `Inter[opsz,wght].ttf` (4.001) from `google/fonts` (`ofl/inter`), under the SIL Open Font License 1.1. The licence is committed next to the file as `OFL-Inter.txt`.
- **Why not `@fontsource-variable/inter`:** its subsets drop the features we use (`case`, `zero`, `cv05`) and the shortcut glyphs (⌘ ⇧ ⌥ ⌫ ↵).
- **One file, made once and committed:** `src/assets/fonts/inter-ui.woff2`, about 73 KB. It has both axes (`wght` 100–900, `opsz` 14–32), Latin plus the shortcut glyphs, and only the features we use. The exact command is in [src/assets/fonts/README.md](../src/assets/fonts/README.md).

- **Private family name `fy-ui`,** following the convention in [fonts.md](fonts.md). An Inter installed on the computer, or an Inter layer being tested on the canvas, can never change how the UI renders.
- **Loading:** the `@font-face` lives in the app CSS, so Vite hashes the file and it lands in the precache ([offline.md](offline.md)). `/canvas` preloads it. `font-display: block` with a short fallback stack (`fy-ui, system-ui, sans-serif`) stops the UI from flashing in another font on the first visit. After that it comes from the precache.
- **Token:** `--font-ui` in `@theme`, set on the app root only. The canvas frame resets it, like every other inherited style.
- **Settings:**
  - `font-optical-sizing: auto` lets the `opsz` axis open up small labels and tighten the big font box, with no tuning from us.
  - `font-feature-settings: "cv05"` everywhere: the lowercase l gets a tail, so "Il1" is readable in layer names and font names.
  - `font-variant-numeric: tabular-nums` on every number field, scrub label and zoom readout, so values don't jitter while scrubbing.
  - Shortcut hints use `case` so ⌘ and arrows sit level with capitals.
- **Rejected:** Instrument Sans (cramped at 11px), Geist, IBM Plex Sans, DM Sans (no tabular figures), plus a round of more expressive faces (Recursive, Martian Mono, Bricolage Grotesque and others). Neutral won: the fonts being tested are the show.

## Icons and animation

- **Icons:** `lucide-react`, plus our own SVG icons for typography-specific concepts.
- **Animation has no library:** CSS, Web Animations and `<ViewTransition>`. Reduced motion is respected everywhere.
- **Notices** use React Aria's toast region. There's no command palette.
- **Tooltips** show the name plus the shortcut. They appear after 500ms on hover and immediately on keyboard focus.

## Colour picker (built from React Aria parts)

- **Controls:** a saturation and brightness area, hue and opacity sliders, a hex field and an opacity % field.
- **Format switch:** Hex, RGB or HSL.
- **EyeDropper button:** Chromium only, and hidden elsewhere.
- **"Colours in this canvas" row:** derived automatically, never stored.
- **Storage:** sRGB as `#RRGGBBAA`.

## Gradient background

- **Types:** linear and radial (centred), with an angle dial plus a number field.
- **Stops:**
  - Click the bar to add a stop, drag to move it, and press Backspace to delete it.
  - Clicking a stop opens the picker.
  - You can have 2 to 8 stops.
- **Stored as** `{ type, angle, stops: [{ offset, color }] }`.
- **Colours interpolate in sRGB,** so the R2 PNG export matches the screen exactly.
