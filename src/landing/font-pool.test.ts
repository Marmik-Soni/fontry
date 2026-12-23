import { describe, expect, it } from 'vitest';

import {
  POOL,
  baselineShift,
  fitScale,
  fontCssUrl,
  parseFontFaces,
  privateFamily,
  shuffled,
} from './font-pool';

describe('font pool', () => {
  it('has 12 different fonts', () => {
    expect(new Set(POOL).size).toBe(12);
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

  it('gives every font the brand capital height, but caps very wide faces', () => {
    const brand = { cap: 70, width: 226, ascent: 92, descent: 24 };
    // A face with smaller capitals is scaled up until they match.
    expect(fitScale(brand, { cap: 56, width: 200, ascent: 90, descent: 20 })).toBeCloseTo(1.25);
    // A very wide face is held to 1.3 times the brand width instead.
    expect(fitScale(brand, { cap: 70, width: 400, ascent: 90, descent: 20 })).toBeCloseTo(
      0.7345,
      3,
    );
    expect(fitScale(brand, { cap: 0, width: 0, ascent: 0, descent: 0 })).toBe(1);
  });

  it('moves each font onto the brand baseline', () => {
    const brand = { cap: 70, width: 226, ascent: 92, descent: 24 };
    expect(baselineShift(brand, brand, 1)).toBe(0);
    // Taller ascent sits its baseline lower on a centred line, so it moves up (negative).
    expect(baselineShift(brand, { cap: 70, width: 226, ascent: 110, descent: 24 }, 1)).toBeCloseTo(
      -0.09,
    );
  });
});
