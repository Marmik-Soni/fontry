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

test('"Coming soon 2027" sits bottom-left and the theme toggle bottom-right', async ({ page }) => {
  await blockGoogleFonts(page);
  await page.goto('/');
  const viewport = page.viewportSize();
  const footer = page.getByRole('contentinfo');
  const soon = await footer.getByText('Coming soon').boundingBox();
  const year = await footer.getByText('2027').boundingBox();
  const toggle = await footer.getByRole('button').boundingBox();
  expect(soon && year && toggle && viewport).toBeTruthy();
  if (!soon || !year || !toggle || !viewport) return;
  expect(soon.x).toBeLessThan(viewport.width / 4);
  expect(year.x).toBeGreaterThan(soon.x + soon.width);
  expect(year.x).toBeLessThan(viewport.width / 2);
  expect(toggle.x + toggle.width).toBeGreaterThan((viewport.width * 3) / 4);
  expect(soon.y).toBeGreaterThan(viewport.height * 0.85);
  expect(Math.abs(soon.y - year.y)).toBeLessThan(1);
});

test('opens in the system colour scheme', async ({ page }) => {
  await blockGoogleFonts(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expect(page.getByRole('button', { name: 'Switch to light mode' })).toHaveText('Light');
});

test('the theme toggle switches modes and remembers the choice', async ({ page, isMobile }) => {
  await blockGoogleFonts(page);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
  const toggle = page.getByRole('button', { name: 'Switch to dark mode' });
  if (isMobile) await toggle.tap();
  else await toggle.click();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#07060b');
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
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
