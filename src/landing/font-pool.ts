// The fonts the wordmark cycles through. A draft: Marmik picks the final list later.
// Each one loads from Google Fonts as a tiny subset holding only the letters of "Fontry".

export const WORD = 'Fontry';

export const POOL = [
  // Loud display
  'Shrikhand',
  'Bagel Fat One',
  'Rampart One',
  'Rubik Glitch',
  'Climate Crisis',
  'Bungee Shade',
  'Silkscreen',
  'Nabla',
  // High-contrast serif
  'Playfair Display',
  'DM Serif Display',
  'Bodoni Moda',
  'Fraunces',
  'Gloock',
  // Grotesk and geometric sans
  'Space Grotesk',
  'Syne',
  'Unbounded',
  'Bricolage Grotesque',
  'Archivo Black',
  // Condensed
  'Bebas Neue',
  'Anton',
  // Mono
  'Space Mono',
  'JetBrains Mono',
  'Major Mono Display',
  // Slab
  'Zilla Slab',
  'Roboto Slab',
  // Rounded
  'Fredoka',
  'Nunito',
  // Script and hand
  'Pacifico',
  'Caveat',
  'Dancing Script',
  // Display oddities
  'Monoton',
  'UnifrakturMaguntia',
] as const;

export interface PoolFont {
  /** Private family name, `fy-g-<slug>`, so an installed copy can never stand in. */
  family: string;
  /** Font-size multiplier that makes the word fill about the same box as Instrument Serif. */
  scale: number;
}

export function privateFamily(name: string) {
  return `fy-g-${name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`;
}

/** One tiny subset of one font: only the letters of the word. */
export function fontCssUrl(name: string) {
  return `https://fonts.googleapis.com/css2?family=${name.replaceAll(' ', '+')}&text=${WORD}&display=block`;
}

/** A new random order of the pool, so every visit meets different fonts first. */
export function shuffled<T>(items: readonly T[], random = Math.random) {
  const rest = [...items];
  const out: T[] = [];
  while (rest.length > 0) out.push(...rest.splice(Math.floor(random() * rest.length), 1));
  return out;
}

/** Reads `font-family` and the first `src: url(…)` of every `@font-face` in Google's CSS. */
export function parseFontFaces(css: string): { name: string; url: string }[] {
  const faces: { name: string; url: string }[] = [];
  for (const block of css.split('@font-face').slice(1)) {
    const name = /font-family:\s*['"]?([^;'"]+)['"]?\s*;/.exec(block)?.[1]?.trim();
    const url = /src:\s*url\(\s*['"]?([^)'"]+)['"]?\s*\)/.exec(block)?.[1];
    if (name && url) faces.push({ name, url });
  }
  return faces;
}

/** Same width as the brand word, but never taller than it by more than 15%. */
export function fitScale(
  brand: { width: number; height: number },
  font: { width: number; height: number },
) {
  if (font.width <= 0 || font.height <= 0) return 1;
  const byWidth = brand.width / font.width;
  const byHeight = (brand.height * 1.15) / font.height;
  return Math.min(Math.max(Math.min(byWidth, byHeight), 0.4), 2.5);
}

function measure(family: string) {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return { width: 0, height: 0 };
  context.font = `100px "${family}"`;
  const metrics = context.measureText(WORD);
  return {
    width: metrics.width,
    height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent,
  };
}

/** Gives up after this many failures in a row (offline, or Google Fonts blocked). */
const MAX_FAILURES = 3;

/**
 * Loads the pool one font at a time, in a random order, and calls `onFont` once each font
 * is fully loaded, so a swap never shows a fallback. Never more than one download at a
 * time, and the main thread gets a breather between fonts, so the page stays smooth while
 * the rest of the pool trickles in. Fonts that fail are skipped.
 */
export async function loadPool(
  names: readonly string[],
  onFont: (font: PoolFont) => void,
  signal: AbortSignal,
) {
  await document.fonts.load(`100px fy-brand`, WORD);
  const brand = measure('fy-brand');
  let failures = 0;
  for (const name of names) {
    if (signal.aborted || failures >= MAX_FAILURES) return;
    try {
      // One after the other on purpose: never more than one font download at a time.
      // oxlint-disable-next-line no-await-in-loop
      const font = await loadOne(name, brand, signal);
      if (signal.aborted) return;
      onFont(font);
      failures = 0;
    } catch {
      failures += 1;
    }
    // oxlint-disable-next-line no-await-in-loop
    await breather();
  }
}

async function loadOne(
  name: string,
  brand: { width: number; height: number },
  signal: AbortSignal,
) {
  const response = await fetch(fontCssUrl(name), { signal });
  if (!response.ok) throw new Error(`css ${response.status}`);
  const face = parseFontFaces(await response.text())[0];
  if (!face) throw new Error('no @font-face');
  const family = privateFamily(face.name);
  const font = new FontFace(family, `url(${face.url})`, { display: 'block' });
  await font.load();
  document.fonts.add(font);
  return { family, scale: fitScale(brand, measure(family)) };
}

/** Waits for a quiet moment on the main thread (or a short pause where that is unsupported). */
function breather() {
  return new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 1000 });
    else setTimeout(resolve, 50);
  });
}
