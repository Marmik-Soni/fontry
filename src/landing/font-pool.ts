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

export function poolCssUrl(names: readonly string[] = POOL) {
  const families = names.map((name) => `family=${name.replaceAll(' ', '+')}`).join('&');
  return `https://fonts.googleapis.com/css2?${families}&text=${WORD}&display=block`;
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

/**
 * Loads the pool and calls `onFont` for each font as soon as it is fully loaded, so a
 * swap never shows a fallback. Failures (offline, blocked) are ignored on purpose.
 */
export async function loadPool(onFont: (font: PoolFont) => void, signal: AbortSignal) {
  await document.fonts.load(`100px fy-brand`, WORD);
  const brand = measure('fy-brand');
  const response = await fetch(poolCssUrl(), { signal });
  if (!response.ok) return;
  const faces = parseFontFaces(await response.text());
  await Promise.allSettled(
    faces.map(async ({ name, url }) => {
      const family = privateFamily(name);
      const face = new FontFace(family, `url(${url})`, { display: 'block' });
      await face.load();
      if (signal.aborted) return;
      document.fonts.add(face);
      onFont({ family, scale: fitScale(brand, measure(family)) });
    }),
  );
}
