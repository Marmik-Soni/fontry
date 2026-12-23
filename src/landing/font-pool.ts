// The fonts the wordmark cycles through: one or two for each kind of person choosing type.
// Each one loads from Google Fonts as a tiny subset holding only the letters of "Fontry".
// An entry is a css2 family spec, so a font can ask for one weight or optical size.

export const WORD = 'Fontry';

export const POOL = [
  // Editorial
  'Playfair Display',
  'Bodoni Moda',
  'Fraunces',
  // Condensed
  'Bebas Neue',
  // Blackletter
  'Grenze Gotisch',
  // Pixel
  'Pixelify Sans',
  // Colour (COLRv1: brings its own colours)
  'Kalnia Glaze',
  // Ink traps: they show at a small optical size and a heavy weight
  'Bricolage Grotesque:opsz,wght@12,800',
  // Corporate and documents
  'Source Serif 4',
  // UI and product
  'Geist:wght@500',
  'Syne:wght@600',
  // Developers
  'JetBrains Mono',
] as const;

export interface PoolFont {
  /** Private family name, `fy-g-<slug>`, so an installed copy can never stand in. */
  family: string;
  /** Font-size multiplier that gives the word the same capital height as Instrument Serif. */
  scale: number;
  /** Vertical nudge, in wordmark sizes, that puts the word on the brand's baseline. */
  shift: number;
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

/** What the wordmark needs to know about a font, measured at 100px. */
export interface WordMetrics {
  /** Height of the capital F. */
  cap: number;
  width: number;
  /** The font's ascent and descent, which decide where its baseline sits in a line. */
  ascent: number;
  descent: number;
}

/**
 * Every font gets the brand's capital height, so the word never looks bigger or smaller,
 * but never more than 1.3 times the brand's width, so wide faces still fit.
 */
export function fitScale(brand: WordMetrics, font: WordMetrics) {
  if (font.cap <= 0 || font.width <= 0) return 1;
  return Math.min(brand.cap / font.cap, (1.3 * brand.width) / font.width);
}

/**
 * The word is centred on its line, and where the baseline lands depends on the font's ascent
 * and descent. This is how far to move it, in wordmark sizes, to sit on the brand's baseline.
 */
export function baselineShift(brand: WordMetrics, font: WordMetrics, scale: number) {
  return (brand.ascent - brand.descent - scale * (font.ascent - font.descent)) / 200;
}

function measure(family: string): WordMetrics {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return { cap: 0, width: 0, ascent: 0, descent: 0 };
  context.font = `100px "${family}"`;
  const word = context.measureText(WORD);
  return {
    cap: context.measureText('F').actualBoundingBoxAscent,
    width: word.width,
    ascent: word.fontBoundingBoxAscent ?? 0,
    descent: word.fontBoundingBoxDescent ?? 0,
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

async function loadOne(name: string, brand: WordMetrics, signal: AbortSignal) {
  const response = await fetch(fontCssUrl(name), { signal });
  if (!response.ok) throw new Error(`css ${response.status}`);
  const face = parseFontFaces(await response.text())[0];
  if (!face) throw new Error('no @font-face');
  const family = privateFamily(face.name);
  const font = new FontFace(family, `url(${face.url})`, { display: 'block' });
  await font.load();
  document.fonts.add(font);
  const metrics = measure(family);
  const scale = fitScale(brand, metrics);
  return { family, scale, shift: baselineShift(brand, metrics, scale) };
}

/** Waits for a quiet moment on the main thread (or a short pause where that is unsupported). */
function breather() {
  return new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) requestIdleCallback(() => resolve(), { timeout: 1000 });
    else setTimeout(resolve, 50);
  });
}
