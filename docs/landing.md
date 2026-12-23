# Landing page

What `/` shows today, and how it hands over to the canvas once that ships.

## Coming-soon phase (until the canvas ships)

- `/` shows only the "Fontry" wordmark (it swaps to a new font on hover) and the tagline "Feel the fonts." No CTA, no links, no form.
- **Background:** a living ribbon gradient, one WebGL fragment shader (`src/landing/ribbon-shader.ts`): two domain-warped ribbons in the brand colours, drawn to a budget of about 0.8 million pixels (3/4 size at most) and stretched, 30 fps at 1.25× speed, paused when the tab is hidden. It holds one still frame with reduced motion or when WebGL runs in software (no GPU), and shows a CSS gradient without WebGL. If the typical frame runs slower than about 22 fps, the canvas shrinks step by step (down to half). The brightest parts ease into white instead of clipping (clipping drew hard contour lines that crawled across large screens), and half a step of 8-bit noise stops banding. A film grain overlay (a 256 px noise tile at device-pixel size) is made in an idle moment from 1.5 s after load, encoded with `toBlob` into a `blob:` URL, and fades in.
- **Smooth first load:** the WebGL context asks for `powerPreference: 'low-power'` (no switch to the big GPU on dual-GPU laptops). The shader compiles in the background with `KHR_parallel_shader_compile` and the first frame draws once it is done; browsers without the extension compile as before.
- **Wordmark fonts:** 12, one or two for each kind of person choosing type: editorial (Playfair Display, Bodoni Moda, Fraunces), condensed (Bebas Neue), blackletter (Grenze Gotisch), pixel (Pixelify Sans), colour (Kalnia Glaze), ink traps (Bricolage Grotesque at 12 pt, 800), corporate (Source Serif 4), UI (Geist, Syne) and developers (JetBrains Mono). Every font gets the brand's capital height (never more than 1.3× its width) and sits on the brand's baseline, so the word never jumps. The brand font is part of the rotation. A swap is a **roll**: each letter slides up and out while the new one slides up in, left to right (about 0.5 s; idle swaps play it slower).
- **Wordmark fonts load one at a time, on demand:** the pool is shuffled once per visit and each font is its own tiny `css2?family=X&text=Fontry` request, never more than one download at a time, with an idle pause between fonts. Nothing downloads during the opening: loading starts about 4.3 s after load, or at the first hover if that comes sooner (that hover is remembered and plays as soon as a font is ready). After that the rest of the pool keeps loading in the background until all are cached. Failed fonts are skipped; three failures in a row stop it. With reduced motion, fonts load only once someone hovers.
- **Opening:** the ribbons drift in from the top-right and bottom-left corners: a soft, liquid-edged reveal travels along that diagonal to the middle over about 4 s while the light fades up.
- **Light and dark:** the page opens in the system colour scheme and follows it live. The toggle saves a choice on the device (`localStorage` key `fontry-theme`, readable before the first paint, unlike IndexedDB), and that choice wins from then on. An inline script, hashed into the CSP, sets `html.dark` before the first paint, so there's no flash. Switching fades the gradient, the background and the text over about 1 s. `theme-color` follows the mode.
- **Text is "tinted ink" in light mode:** near-black (`#2a2a2a` wordmark, `#262626` tagline) with `mix-blend-mode: multiply`, so the ribbon tints the words where it passes under them. The blend turns on only once a fade to light has finished. In dark mode the text is plain white.
- **Poster corners** replace the footer, on every screen size: "Coming soon 2027" bottom-left and the light/dark toggle ("Dark" / "Light") bottom-right, in small Inter text. There are no social links on the site.
- **Share image:** the approved two-glow OG image (`scripts/og/og_image.py`, same seeds), with the text multiplied in as tinted ink. It echoes the opening but does not have to match it.

## Returning users

- **There's no auto-redirect.** The site root always shows the landing page.
- **For users with saved work, the CTA reads "Continue →"** and has its own transition into their work. On hover, the canvas chunk _and_ the saved session are prefetched, so the canvas never appears empty mid-transition.
- **The CTA fades in after a quick IndexedDB check** (about 50ms), so nobody ever sees the label swap.
- `/canvas` (bookmark or installed app) opens the saved work directly.

## Transitions

- Uses React 19.3's stable `<ViewTransition>`.
- **New users:** the CTA morphs into the tools island, and the "Fontry" title becomes the first text layer, with a caret at the end. The two pairs share transition names.
- **The canvas code must already be loaded at click time.** If it isn't, we wait for it before starting the transition.
- Browsers without View Transitions switch instantly. Reduced motion gets a quick fade.
