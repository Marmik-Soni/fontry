import { describe, expect, it } from 'vitest';

import { POOL, fitScale, fontCssUrl, parseFontFaces, privateFamily, shuffled } from './font-pool';

describe('font pool', () => {
  it('has 32 different fonts', () => {
    expect(new Set(POOL).size).toBe(32);
  });

  it('asks Google Fonts for a tiny subset of one font per request', () => {
    const url = new URL(fontCssUrl('Bebas Neue'));
    expect(url.origin).toBe('https://fonts.googleapis.com');
    expect(url.searchParams.getAll('family')).toEqual(['Bebas Neue']);
    expect(url.searchParams.get('text')).toBe('Fontry');
  });

  it('shuffles the pool without losing or repeating a font', () => {
    const order = shuffled(POOL);
    expect(order).toHaveLength(POOL.length);
    expect(new Set(order)).toEqual(new Set(POOL));
    // A fixed "random" gives a fixed, different order.
    expect(shuffled(['a', 'b', 'c'], () => 0.99)).toEqual(['c', 'b', 'a']);
  });

  it('uses private family names', () => {
    expect(privateFamily('Bebas Neue')).toBe('fy-g-bebas-neue');
    expect(privateFamily('DM Serif Display')).toBe('fy-g-dm-serif-display');
  });

  it("reads every @font-face from Google's CSS", () => {
    const css = `
@font-face {
  font-family: 'Bebas Neue';
  font-style: normal;
  font-weight: 400;
  font-display: block;
  src: url(https://fonts.gstatic.com/l/font?kit=abc) format('woff2');
}
@font-face {
  font-family: 'Nabla';
  src: url(https://fonts.gstatic.com/l/font?kit=def) format('woff2');
}`;
    expect(parseFontFaces(css)).toEqual([
      { name: 'Bebas Neue', url: 'https://fonts.gstatic.com/l/font?kit=abc' },
      { name: 'Nabla', url: 'https://fonts.gstatic.com/l/font?kit=def' },
    ]);
    expect(parseFontFaces('')).toEqual([]);
  });

  it('scales each font to the width of the brand word, within limits', () => {
    const brand = { width: 226, height: 100 };
    expect(fitScale(brand, { width: 452, height: 80 })).toBeCloseTo(0.5);
    // A narrow, tall face is capped by height so it never towers over the tagline.
    expect(fitScale(brand, { width: 113, height: 100 })).toBeCloseTo(1.15);
    expect(fitScale(brand, { width: 0, height: 0 })).toBe(1);
  });
});
