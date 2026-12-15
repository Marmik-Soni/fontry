import { expect, test } from '@playwright/test';

import { blockGoogleFonts, fakeGoogleFonts } from './google-fonts';

// The coming-soon landing page: the live wordmark, the poster corners and the response headers.

const word = (page: import('@playwright/test').Page) => page.locator('.wm-box > .wm-word');

test('hovering or tapping the wordmark swaps it to a pool font', async ({ page, isMobile }) => {
  await fakeGoogleFonts(page);
  await page.goto('/');
  await page.waitForFunction(() =>
    [...document.fonts].some(
      (font) => font.family.includes('fy-g-space-mono') && font.status === 'loaded',
    ),
  );
  const box = page.locator('.wm-box');
  if (isMobile) await box.tap();
  else await box.hover();
  await expect(word(page)).toHaveCSS('font-family', /fy-g-space-mono/);
  await expect(word(page)).toHaveText('Fontry');
});

test('with Google Fonts unreachable the wordmark stays in the brand font', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await blockGoogleFonts(page);
  await page.goto('/');
  await page.locator('.wm-box').hover({ force: true });
  await page.waitForTimeout(500);
  await expect(word(page)).not.toHaveCSS('font-family', /fy-g-/);
  expect(errors).toEqual([]);
});

test('nothing scrolls sideways on a 320px screen', async ({ page }) => {
  await blockGoogleFonts(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('the poster corners sit in the bottom corners', async ({ page }) => {
  await blockGoogleFonts(page);
  await page.goto('/');
  const viewport = page.viewportSize();
  const footer = page.getByRole('contentinfo');
  const soon = await footer.getByText('Coming soon').boundingBox();
  const year = await footer.getByText('2027').boundingBox();
  expect(soon && year && viewport).toBeTruthy();
  if (!soon || !year || !viewport) return;
  expect(soon.x).toBeLessThan(viewport.width / 4);
  expect(year.x + year.width).toBeGreaterThan((viewport.width * 3) / 4);
  expect(soon.y).toBeGreaterThan(viewport.height * 0.85);
  expect(Math.abs(soon.y - year.y)).toBeLessThan(1);
});

test('pages are served with the security headers', async ({ request }) => {
  const response = await request.get('/');
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain("default-src 'self'");
  expect(headers['content-security-policy']).toContain('sha256-');
  expect(headers['content-security-policy']).not.toContain('__INLINE_SCRIPT_HASHES__');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
});
